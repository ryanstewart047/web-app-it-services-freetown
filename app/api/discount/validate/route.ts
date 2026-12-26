import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { code, email, subtotal } = body;

    const numericSubtotal = Number(subtotal);
    if (!code || typeof code !== 'string' || !Number.isFinite(numericSubtotal) || numericSubtotal < 0) {
      return NextResponse.json({ error: 'Missing or invalid parameters' }, { status: 400 });
    }

    const discountCode = await prisma.discountCode.findUnique({
      where: { code: code.trim().toUpperCase() }
    });

    if (!discountCode) {
      return NextResponse.json({ error: 'Invalid discount code' }, { status: 404 });
    }

    if (!discountCode.active) {
      return NextResponse.json({ error: 'This discount code is inactive' }, { status: 400 });
    }

    if (discountCode.expiresAt && new Date(discountCode.expiresAt) < new Date()) {
      return NextResponse.json({ error: 'This discount code has expired' }, { status: 400 });
    }

    if (discountCode.usageLimit !== null && discountCode.timesUsed >= discountCode.usageLimit) {
      return NextResponse.json({ error: 'This discount code has reached its usage limit' }, { status: 400 });
    }

    if (discountCode.specificEmail) {
      if (!email || typeof email !== 'string' || discountCode.specificEmail.toLowerCase() !== email.trim().toLowerCase()) {
        return NextResponse.json({ error: 'This discount code is restricted to a specific email address. Enter your matching email first.' }, { status: 400 });
      }
    }

    let calculatedDiscount = 0;
    if (discountCode.discountType === 'percentage') {
      const pct = Math.min(100, Math.max(0, Number(discountCode.discountAmount)));
      calculatedDiscount = (numericSubtotal * pct) / 100;
    } else if (discountCode.discountType === 'fixed') {
      calculatedDiscount = Math.max(0, Number(discountCode.discountAmount));
    }

    calculatedDiscount = Math.max(0, Math.min(calculatedDiscount, numericSubtotal));

    return NextResponse.json({
      valid: true,
      discountType: discountCode.discountType,
      discountAmount: discountCode.discountAmount,
      calculatedDiscount
    });
  } catch (error) {
    console.error('Discount Validation Error:', error);
    return NextResponse.json({ error: 'Internal server error validating code' }, { status: 500 });
  }
}
