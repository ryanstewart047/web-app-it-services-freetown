import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { getTrustedAppUrl } from '@/lib/server/security';

export const dynamic = 'force-dynamic';

const STRIPE_PLANS: Record<string, { name: string; unitAmount: number }> = {
  single: { name: 'ForensicLens Quick Audit Pack', unitAmount: 199 },
  monthly: { name: 'ForensicLens Pro Monthly', unitAmount: 499 },
  lifetime: { name: 'ForensicLens Pro Founder Lifetime', unitAmount: 3900 },
};

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { planId, customerEmail } = body;

    const plan = typeof planId === 'string' ? STRIPE_PLANS[planId] : undefined;
    if (!plan) {
      return NextResponse.json({ error: 'Invalid planId.' }, { status: 400 });
    }

    const stripeKey = process.env.STRIPE_SECRET_KEY;
    if (!stripeKey) {
      return NextResponse.json({
        error: 'STRIPE_SECRET_KEY is not configured in server environment.',
      }, { status: 503 });
    }

    const stripe = new Stripe(stripeKey, { apiVersion: '2023-10-16' as any });

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      customer_email: customerEmail || undefined,
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: plan.name,
              description: 'Official BridgeTech ForensicLens Pro License Key with Unlimited AI & ELA Analysis',
            },
            unit_amount: plan.unitAmount,
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      success_url: getTrustedAppUrl('/forensics-pro/pricing?session_id={CHECKOUT_SESSION_ID}&status=success'),
      cancel_url: getTrustedAppUrl('/forensics-pro/pricing?status=cancelled'),
      metadata: {
        planId,
        customerEmail: typeof customerEmail === 'string' ? customerEmail : '',
      },
    });

    return NextResponse.json({ url: session.url, sessionId: session.id });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || 'Failed to initialize Stripe checkout session' }, { status: 500 });
  }
}
