import { NextRequest, NextResponse } from 'next/server';
import { capturePayPalOrder } from '@/lib/paypal';
import { getSurpriseReveal, updateSurpriseRevealPayment } from '@/lib/surprise-reveal-storage';
import { emailTemplates, sendEmail } from '@/lib/email';
import { prisma } from '@/lib/prisma';
import { getTrustedAppUrl } from '@/lib/server/security';

export const dynamic = 'force-dynamic';

const EXPECTED_PLAN_USD: Record<string, number> = {
  single: 1.25,
  monthly: 7.5,
  lifetime: 25.0,
};

const localConsumedPayPalOrders = new Set<string>();
let paypalTableReady: Promise<boolean> | null = null;

async function ensurePayPalConsumedTable(): Promise<boolean> {
  if (!process.env.DATABASE_URL) return false;
  if (!paypalTableReady) {
    paypalTableReady = (async () => {
      try {
        await prisma.$executeRawUnsafe(`
          CREATE TABLE IF NOT EXISTS "PayPalConsumedOrder" (
            "paypalOrderId" TEXT PRIMARY KEY,
            "captureId" TEXT,
            "revealCode" TEXT,
            "planId" TEXT,
            "amountUsd" DOUBLE PRECISION,
            "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
          )
        `);
        return true;
      } catch (e) {
        console.error('[PayPalConsumedOrder] Init failed:', e);
        return false;
      }
    })();
  }
  return paypalTableReady;
}

async function claimPayPalOrderOnce(
  paypalOrderId: string,
  captureId: string | undefined,
  revealCode: string,
  planId: string,
  amountUsd: number
): Promise<boolean> {
  if (localConsumedPayPalOrders.has(paypalOrderId)) return false;
  localConsumedPayPalOrders.add(paypalOrderId);

  if (await ensurePayPalConsumedTable()) {
    const inserted = await prisma.$executeRawUnsafe(
      `INSERT INTO "PayPalConsumedOrder" ("paypalOrderId", "captureId", "revealCode", "planId", "amountUsd")
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT ("paypalOrderId") DO NOTHING`,
      paypalOrderId,
      captureId || null,
      revealCode || null,
      planId,
      amountUsd
    );
    return inserted > 0;
  }

  return true;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { orderId, code, customerEmail, customerPhone, selectedPlan = 'single' } = body;

    if (!orderId || typeof orderId !== 'string') {
      return NextResponse.json({ success: false, error: 'Order ID is required.' }, { status: 400 });
    }

    if (typeof selectedPlan !== 'string' || !(selectedPlan in EXPECTED_PLAN_USD)) {
      return NextResponse.json({ success: false, error: 'Invalid selectedPlan.' }, { status: 400 });
    }

    const captureResult = await capturePayPalOrder(orderId.trim());

    if (captureResult.status !== 'COMPLETED' || (captureResult.captureStatus && captureResult.captureStatus !== 'COMPLETED')) {
      return NextResponse.json(
        { success: false, error: `Payment not completed. Status: ${captureResult.captureStatus || captureResult.status}` },
        { status: 400 }
      );
    }

    // Verify exact currency & captured amount matches the requested plan (prevents paying $1.25 for $25 lifetime)
    const capturedCurrency = captureResult.amount?.currency_code?.toUpperCase();
    const capturedValue = Number(captureResult.amount?.value);
    const expectedUsd = EXPECTED_PLAN_USD[selectedPlan];

    if (capturedCurrency !== 'USD' || !Number.isFinite(capturedValue) || Math.abs(capturedValue - expectedUsd) > 0.01) {
      return NextResponse.json(
        {
          success: false,
          error: `Payment verification failed: expected $${expectedUsd.toFixed(2)} USD for plan "${selectedPlan}", got ${capturedValue} ${capturedCurrency || 'unknown'}.`,
        },
        { status: 400 }
      );
    }

    // Verify reveal code matches purchase_unit reference_id if the PayPal order was bound to a reveal code
    const cleanCode = typeof code === 'string' ? code.trim() : '';
    if (
      captureResult.referenceId &&
      captureResult.referenceId.startsWith('celebrate-') &&
      cleanCode &&
      captureResult.referenceId !== cleanCode
    ) {
      return NextResponse.json(
        { success: false, error: 'PayPal order does not match this reveal code.' },
        { status: 400 }
      );
    }

    const claimed = await claimPayPalOrderOnce(orderId.trim(), captureResult.captureId, cleanCode, selectedPlan, capturedValue);
    if (!claimed) {
      return NextResponse.json(
        { success: false, error: 'This PayPal transaction has already been applied.' },
        { status: 409 }
      );
    }

    const email = (customerEmail || captureResult.payer?.email_address || '').trim();
    const payerName = captureResult.payer?.name
      ? `${captureResult.payer.name.given_name || ''} ${captureResult.payer.name.surname || ''}`.trim()
      : '';

    let updatedReveal = null;

    if (cleanCode) {
      const existingReveal = await getSurpriseReveal(cleanCode);

      updatedReveal = await updateSurpriseRevealPayment(cleanCode, 'approved', {
        customerEmail: email,
        customerPhone: customerPhone ? customerPhone.trim() : undefined,
        selectedPlan,
        paymentMethod: 'paypal',
      });

      if (email && email.includes('@')) {
        try {
          const revealUrl = getTrustedAppUrl(`/surprise/${encodeURIComponent(cleanCode)}`);
          const recipientName = existingReveal?.recipientName || 'Celebrant';
          const achievement = existingReveal?.achievement || 'Recognition Award';

          const template = emailTemplates.surpriseCertificateApproved({
            recipientName,
            achievement,
            certificateUrl: `${revealUrl}?download=1`,
            code: cleanCode,
            revealUrl,
          });

          await sendEmail({
            to: email,
            subject: template.subject,
            html: template.html,
            text: template.text,
          });
        } catch (emailErr) {
          console.warn('[PayPal Capture] Confirmation email error:', emailErr);
        }
      }
    }

    return NextResponse.json({
      success: true,
      captureId: captureResult.captureId,
      status: captureResult.status,
      payer: {
        email,
        name: payerName,
      },
      reveal: updatedReveal
        ? {
            code: updatedReveal.code,
            recipientName: updatedReveal.recipientName,
            achievement: updatedReveal.achievement,
            paymentStatus: updatedReveal.paymentStatus,
            selectedPlan: updatedReveal.selectedPlan,
          }
        : null,
      message: 'Payment captured and approved successfully!',
    });
  } catch (error) {
    console.error('[PayPal Capture Order API] Error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to capture PayPal payment.',
      },
      { status: 500 }
    );
  }
}
