import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendEmail } from '@/lib/email';
import { sanitizeText } from '@/lib/admin-guard';
import Stripe from 'stripe';
import { checkRateLimit, createRateLimitKey, getClientIp } from '@/lib/server/rate-limiter';
import { generateSecureLicenseKey, issueForensicsLicense } from '@/lib/server/forensics-license';

export const dynamic = 'force-dynamic';

// ─── CARD VALIDATION UTILITIES ───────────────────────────────────────────────

/**
 * Validates a card number using Luhn algorithm (Mod 10 Check)
 */
function validateLuhn(cardNumber: string): boolean {
  const digits = cardNumber.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;

  let sum = 0;
  let shouldDouble = false;

  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = parseInt(digits.charAt(i), 10);
    if (isNaN(digit)) return false;

    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }

    sum += digit;
    shouldDouble = !shouldDouble;
  }

  return sum % 10 === 0;
}

/**
 * Identifies card network brand
 */
function getCardBrand(cardNumber: string): { brand: string; cvcLength: number } | null {
  const clean = cardNumber.replace(/\D/g, '');

  if (/^4[0-9]{12}(?:[0-9]{3})?(?:[0-9]{3})?$/.test(clean)) {
    return { brand: 'Visa', cvcLength: 3 };
  }
  if (/^(?:5[1-5][0-9]{2}|222[1-9]|22[3-9][0-9]|2[3-6][0-9]{2}|27[01][0-9]|2720)[0-9]{12}$/.test(clean)) {
    return { brand: 'Mastercard', cvcLength: 3 };
  }
  if (/^3[47][0-9]{13}$/.test(clean)) {
    return { brand: 'American Express', cvcLength: 4 };
  }
  if (/^(?:6011|65[0-9]{2}|64[4-9][0-9]|622(?:12[6-9]|1[3-9][0-9]|[2-8][0-9]{2}|9[01][0-9]|92[0-5]))[0-9]{10,12}$/.test(clean)) {
    return { brand: 'Discover', cvcLength: 3 };
  }
  if (/^(?:30[0-5]|36[0-9]|38[0-9])[0-9]{11}$/.test(clean)) {
    return { brand: 'Diners Club', cvcLength: 3 };
  }
  if (/^(?:2131|1800|35[0-9]{3})[0-9]{11}$/.test(clean)) {
    return { brand: 'JCB', cvcLength: 3 };
  }

  // Generic fallback if Luhn passes
  if (clean.length >= 13 && clean.length <= 19) {
    return { brand: 'Credit/Debit Card', cvcLength: 3 };
  }

  return null;
}

/**
 * Validates expiration date (Month 01-12, Year must not be in past)
 */
function validateExpiration(expiry: string): { valid: boolean; error?: string; expMonth?: number; expYear?: number } {
  if (!expiry || !expiry.includes('/')) {
    return { valid: false, error: 'Expiration date must be in MM/YY format.' };
  }

  const parts = expiry.split('/');
  if (parts.length !== 2) {
    return { valid: false, error: 'Expiration date must be in MM/YY format.' };
  }

  const expMonth = parseInt(parts[0].trim(), 10);
  let expYear = parseInt(parts[1].trim(), 10);

  if (isNaN(expMonth) || isNaN(expYear)) {
    return { valid: false, error: 'Invalid expiration date format.' };
  }

  if (expMonth < 1 || expMonth > 12) {
    return { valid: false, error: 'Expiration month must be between 01 and 12.' };
  }

  // Convert 2-digit year to 4-digit year (e.g. 26 -> 2026)
  if (expYear < 100) {
    expYear += 2000;
  }

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1; // 1-indexed

  if (expYear < currentYear) {
    return { valid: false, error: `Card has expired (Year ${expYear} is in the past). Please use a valid card.` };
  }

  if (expYear === currentYear && expMonth < currentMonth) {
    return { valid: false, error: `Card has expired (${parts[0].trim()}/${parts[1].trim()} is in the past). Please use a valid card.` };
  }

  if (expYear > currentYear + 20) {
    return { valid: false, error: 'Expiration year exceeds reasonable limit (maximum 20 years in future).' };
  }

  return { valid: true, expMonth, expYear };
}

/**
 * Validates Security Code (CVC/CVV)
 */
function validateCvc(cvc: string, expectedLength: number = 3): { valid: boolean; error?: string } {
  const cleanCvc = (cvc || '').replace(/\D/g, '');

  if (cleanCvc.length !== expectedLength && cleanCvc.length !== 3 && cleanCvc.length !== 4) {
    return { valid: false, error: `Security code (CVC/CVV) must be ${expectedLength} digits.` };
  }

  if (/^0+$/.test(cleanCvc)) {
    return { valid: false, error: 'Security code (CVC/CVV) cannot be all zeros.' };
  }

  return { valid: true };
}

// ─── MAIN PAYMENT HANDLER ───────────────────────────────────────────────────

export async function POST(request: NextRequest) {
  try {
    const clientIp = getClientIp(request.headers);
    const rate = checkRateLimit(createRateLimitKey(clientIp, 'forensics-checkout'), {
      maxRequests: 5,
      windowMs: 15 * 60 * 1000,
    });
    if (rate.isLimited) {
      return NextResponse.json(
        { error: 'Too many payment attempts. Please wait 15 minutes before trying again.' },
        { status: 429 }
      );
    }

    const body = await request.json();
    const {
      planId,
      customerName,
      customerEmail,
      cardNumber,
      cardExpiry,
      cardCvc,
      billingZip,
    } = body;

    // 1. Validate Customer Information
    if (!customerName || customerName.trim().length < 3) {
      return NextResponse.json({ error: 'Please enter your full cardholder name.' }, { status: 400 });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!customerEmail || !emailRegex.test(customerEmail.trim())) {
      return NextResponse.json({ error: 'Please enter a valid email address to receive your license key.' }, { status: 400 });
    }

    // 2. Validate Card Number with Luhn Check
    const cleanCard = (cardNumber || '').replace(/\s+/g, '');
    if (!cleanCard) {
      return NextResponse.json({ error: 'Card number is required.' }, { status: 400 });
    }

    const cardBrandInfo = getCardBrand(cleanCard);
    if (!cardBrandInfo) {
      return NextResponse.json({ error: 'Invalid card number format. Please check the digits and try again.' }, { status: 400 });
    }

    if (!validateLuhn(cleanCard)) {
      return NextResponse.json({ error: 'Invalid card number: Checksum validation failed. Please re-check your card number.' }, { status: 400 });
    }

    // 3. Validate Expiration Date (Month & Year)
    const expiryValidation = validateExpiration(cardExpiry);
    if (!expiryValidation.valid) {
      return NextResponse.json({ error: expiryValidation.error }, { status: 400 });
    }

    // 4. Validate CVC / CVV
    const cvcValidation = validateCvc(cardCvc, cardBrandInfo.cvcLength);
    if (!cvcValidation.valid) {
      return NextResponse.json({ error: cvcValidation.error }, { status: 400 });
    }

    // 5. Validate Billing ZIP
    if (!billingZip || billingZip.trim().length < 3) {
      return NextResponse.json({ error: 'Please enter a valid billing postal or ZIP code.' }, { status: 400 });
    }

    // 6. Strict Plan Pricing Lookup (no silent default on unknown planId)
    const PLANS: Record<string, { title: string; amount: number; ttlDays: number | null }> = {
      single: { title: 'ForensicLens Quick Audit Pack', amount: 1.99, ttlDays: 7 },
      monthly: { title: 'ForensicLens Pro Monthly', amount: 4.99, ttlDays: 31 },
      lifetime: { title: 'ForensicLens Pro Founder Lifetime', amount: 39.0, ttlDays: null },
    };
    const planConfig = typeof planId === 'string' ? PLANS[planId] : undefined;
    if (!planConfig) {
      return NextResponse.json({ error: 'Invalid subscription plan selected.' }, { status: 400 });
    }
    const planTitle = planConfig.title;
    const amount = planConfig.amount;

    // 7. Live Bank Authorization & Sufficient Funds Verification
    const stripeKey = process.env.STRIPE_SECRET_KEY;

    if (!stripeKey) {
      return NextResponse.json({
        error: '❌ Payment Gateway Offline: STRIPE_SECRET_KEY is not configured on the server. Live cards cannot be charged or verified for sufficient funds without an active merchant payment gateway.',
      }, { status: 503 });
    }

    // LIVE STRIPE GATEWAY CHARGE
    const stripe = new Stripe(stripeKey, { apiVersion: '2023-10-16' as any });

    try {
      // Create token for card with string types for month and year
      const token = await stripe.tokens.create({
        card: {
          number: cleanCard,
          exp_month: String(expiryValidation.expMonth!),
          exp_year: String(expiryValidation.expYear!),
          cvc: cardCvc.trim(),
          name: customerName.trim(),
          address_zip: billingZip.trim(),
        },
      });

      // Charge card directly
      const charge = await stripe.charges.create({
        amount: Math.round(amount * 100), // amount in cents
        currency: 'usd',
        source: token.id,
        description: `BridgeTech ForensicLens Pro - ${planTitle} (${customerEmail})`,
        receipt_email: customerEmail.trim(),
        metadata: {
          customerName: sanitizeText(customerName),
          customerEmail: sanitizeText(customerEmail),
          planId,
        },
      });

      if (charge.status !== 'succeeded') {
        return NextResponse.json({
          error: `Payment failed: ${charge.failure_message || 'The bank declined this transaction.'}`,
        }, { status: 402 });
      }
    } catch (stripeErr: any) {
      console.error('[Stripe Charge Error]', stripeErr);

      // Handle specific bank decline codes
      if (stripeErr.type === 'StripeCardError' || stripeErr.code === 'card_declined') {
        const declineCode = stripeErr.decline_code;
        if (declineCode === 'insufficient_funds') {
          return NextResponse.json({
            error: '❌ Card Declined: Insufficient funds in this account. Please use a card with sufficient balance.',
          }, { status: 402 });
        }
        if (declineCode === 'expired_card') {
          return NextResponse.json({
            error: '❌ Card Declined: This card is expired according to the issuing bank.',
          }, { status: 402 });
        }
        if (declineCode === 'incorrect_cvc') {
          return NextResponse.json({
            error: "❌ Card Declined: The security code (CVC/CVV) is incorrect.",
          }, { status: 402 });
        }
        if (declineCode === 'lost_card' || declineCode === 'stolen_card') {
          return NextResponse.json({
            error: '❌ Card Declined: This card has been reported lost or stolen by the issuer bank.',
          }, { status: 402 });
        }
        return NextResponse.json({
          error: `❌ Card Declined by Bank: ${stripeErr.message || 'Transaction could not be authorized.'}`,
        }, { status: 402 });
      }

      return NextResponse.json({
        error: stripeErr.message || 'Payment processing gateway error. Please try again.',
      }, { status: 500 });
    }

    // 8. Generate CSPRNG License Key & Persist in ForensicsLicense + Order
    const licenseKey = generateSecureLicenseKey('BTFL-PRO');
    const orderNumber = `FL-${Date.now().toString().slice(-6)}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const expiresAt = planConfig.ttlDays ? new Date(Date.now() + planConfig.ttlDays * 24 * 60 * 60 * 1000) : null;

    await issueForensicsLicense({
      licenseKey,
      planId,
      planTitle,
      tier: 'pro',
      customerEmail: sanitizeText(customerEmail),
      orderNumber,
      expiresAt,
    });

    // 9. Record Verified Order in Database (never store card expiry or license secret in notes)
    try {
      if (prisma.order) {
        await prisma.order.create({
          data: {
            orderNumber,
            customerName: sanitizeText(customerName),
            customerEmail: sanitizeText(customerEmail),
            customerPhone: 'N/A (Card Checkout)',
            customerAddress: billingZip ? `ZIP: ${sanitizeText(billingZip)}` : 'Digital Delivery',
            subtotal: amount,
            discountAmount: 0,
            tax: 0,
            total: amount,
            paymentMethod: `${cardBrandInfo.brand} ending in ${cleanCard.slice(-4)}`,
            paymentStatus: 'PAID',
            orderStatus: 'COMPLETED',
            notes: `Verified Bank Charge: $${amount.toFixed(2)} (${planTitle}).`,
          },
        }).catch((dbErr) => {
          console.warn('[Forensics Order DB Warning]', dbErr?.message);
        });
      }
    } catch (e) {
      console.warn('[Forensics Order DB Error]', e);
    }

    // 10. Email License Key to Customer
    try {
      await sendEmail({
        to: customerEmail.trim(),
        subject: `Your BridgeTech ForensicLens Pro License Key (${licenseKey})`,
        text: `Hello ${customerName},\n\nThank you for purchasing ${planTitle} ($${amount.toFixed(2)}).\n\nYour payment has been authorized and verified.\n\nYour License Key: ${licenseKey}\n\nHow to activate:\n1. Open the BridgeTech ForensicLens extension on Chrome or Edge.\n2. Click "Have a Pro Key?"\n3. Enter ${licenseKey} and click Activate.\n\nBest regards,\nBridgeTech IT Services Team`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
            <div style="text-align: center; margin-bottom: 24px;">
              <h1 style="color: #040e40; margin: 0; font-size: 24px;">BridgeTech IT Services</h1>
              <p style="color: #ef4444; font-weight: bold; margin: 4px 0 0 0; letter-spacing: 2px; font-size: 11px;">OFFICIAL FORENSICLENS PRO LICENSE DELIVERY</p>
            </div>

            <p style="color: #334155; font-size: 14px;">Hello <strong>${sanitizeText(customerName)}</strong>,</p>
            <p style="color: #334155; font-size: 14px;">Thank you for purchasing <strong>${planTitle}</strong>. Your payment of <strong>$${amount.toFixed(2)}</strong> on card ending in <strong>${cleanCard.slice(-4)}</strong> has been processed and verified successfully.</p>

            <div style="background: #0f172a; border: 2px solid #06b6d4; border-radius: 8px; padding: 18px; text-align: center; margin: 24px 0;">
              <p style="color: #94a3b8; font-size: 11px; margin: 0 0 6px 0; text-transform: uppercase; letter-spacing: 1px;">Your Pro License Key</p>
              <p style="color: #38bdf8; font-size: 20px; font-weight: bold; font-family: monospace; margin: 0; letter-spacing: 2px;">${licenseKey}</p>
            </div>

            <h3 style="color: #040e40; font-size: 15px; margin-top: 24px;">How to Activate on Chrome & Edge:</h3>
            <ol style="color: #475569; font-size: 13px; padding-left: 20px; line-height: 1.6;">
              <li>Open the <strong>BridgeTech ForensicLens</strong> side panel in your browser.</li>
              <li>Click <strong>&quot;Have a Pro Key?&quot;</strong> in the bottom footer.</li>
              <li>Paste <strong>${licenseKey}</strong> and click <strong>Activate License</strong>.</li>
            </ol>

            <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 30px 0;" />
            <p style="color: #94a3b8; font-size: 11px; text-align: center;">Order Number: ${orderNumber} • BridgeTech IT Services • https://www.itservicesfreetown.com</p>
          </div>
        `,
      }).catch((emailErr) => {
        console.warn('[Email Sending Notice]', emailErr?.message);
      });
    } catch (e) {
      console.warn('[Email Sending Error]', e);
    }

    return NextResponse.json({
      success: true,
      orderNumber,
      licenseKey,
      planTitle,
      amount,
      cardBrand: cardBrandInfo.brand,
      cardLast4: cleanCard.slice(-4),
      message: 'Card payment authorized and verified successfully. Pro License Key issued.',
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Failed to process card payment.' },
      { status: 500 }
    );
  }
}
