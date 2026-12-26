import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin, sanitizeText } from '@/lib/admin-guard';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const authError = requireAdmin(request);
  if (authError) return authError;

  try {
    const codes = await prisma.discountCode.findMany({
      orderBy: { createdAt: 'desc' }
    });
    return NextResponse.json(codes);
  } catch (error) {
    console.error('Fetch Discount Codes Error:', error);
    return NextResponse.json({ error: 'Failed to fetch discount codes' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const authError = requireAdmin(request);
  if (authError) return authError;

  try {
    const body = await request.json();
    const { code, discountType, discountAmount, expiresAt, usageLimit, specificEmail } = body;

    if (!code || !discountType || discountAmount === undefined) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    if (discountType !== 'percentage' && discountType !== 'fixed') {
      return NextResponse.json({ error: 'Invalid discountType. Must be "percentage" or "fixed".' }, { status: 400 });
    }

    const parsedAmount = Number(discountAmount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      return NextResponse.json({ error: 'discountAmount must be a positive number' }, { status: 400 });
    }
    if (discountType === 'percentage' && parsedAmount > 100) {
      return NextResponse.json({ error: 'Percentage discount cannot exceed 100%' }, { status: 400 });
    }

    const parsedUsageLimit = usageLimit !== undefined && usageLimit !== null && usageLimit !== ''
      ? parseInt(String(usageLimit), 10)
      : null;
    if (parsedUsageLimit !== null && (!Number.isFinite(parsedUsageLimit) || parsedUsageLimit < 1)) {
      return NextResponse.json({ error: 'usageLimit must be >= 1' }, { status: 400 });
    }

    const cleanCode = sanitizeText(code).toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (!cleanCode) {
      return NextResponse.json({ error: 'Invalid discount code characters' }, { status: 400 });
    }

    const discountCode = await prisma.discountCode.create({
      data: {
        code: cleanCode,
        discountType,
        discountAmount: parsedAmount,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
        usageLimit: parsedUsageLimit,
        specificEmail: specificEmail ? sanitizeText(specificEmail).toLowerCase() : null,
        active: true
      }
    });

    return NextResponse.json(discountCode);
  } catch (error: any) {
    if (error.code === 'P2002') {
      return NextResponse.json({ error: 'Discount code already exists' }, { status: 400 });
    }
    console.error('Create Discount Code Error:', error);
    return NextResponse.json({ error: 'Failed to create discount code' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const authError = requireAdmin(request);
  if (authError) return authError;

  try {
    const body = await request.json();
    const { id, active } = body;

    if (!id) {
      return NextResponse.json({ error: 'Missing code ID' }, { status: 400 });
    }

    const discountCode = await prisma.discountCode.update({
      where: { id },
      data: { active: Boolean(active) }
    });

    return NextResponse.json(discountCode);
  } catch (error) {
    console.error('Update Discount Code Error:', error);
    return NextResponse.json({ error: 'Failed to update discount code' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const authError = requireAdmin(request);
  if (authError) return authError;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Missing code ID' }, { status: 400 });
    }

    await prisma.discountCode.delete({
      where: { id }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete Discount Code Error:', error);
    return NextResponse.json({ error: 'Failed to delete discount code' }, { status: 500 });
  }
}
