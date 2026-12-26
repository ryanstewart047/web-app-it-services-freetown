import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendEmail, emailTemplates } from '@/lib/email';
import { captureEmailLead } from '@/lib/email-leads';
import { requireAdmin, sanitizeText } from '@/lib/admin-guard';
import { issueCapabilityToken } from '@/lib/server/security';

const ALLOWED_PAYMENT_METHODS = new Set(['mobile_money', 'afrimoney', 'cash_on_delivery', 'bank_transfer', 'card']);

// POST /api/orders – Create a new order (public, customer-facing)
// SECURITY: Aggregates duplicate items, enforces atomic DB stock & discount constraints,
//           and ignores all client-submitted prices, subtotals, discounts, and totals.
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      customerName,
      customerEmail,
      customerPhone,
      customerAddress,
      items,
      discountCode,
      paymentMethod,
      mobileMoneyNumber,
      notes,
    } = body;

    if (!Array.isArray(items) || items.length === 0 || items.length > 100) {
      return NextResponse.json({ error: 'Order must contain 1 to 100 items.' }, { status: 400 });
    }
    if (!customerName || !customerEmail || !paymentMethod) {
      return NextResponse.json({ error: 'Name, email, and payment method are required.' }, { status: 400 });
    }

    const safeName = sanitizeText(customerName);
    const safeEmail = sanitizeText(customerEmail).toLowerCase();
    const safePhone = sanitizeText(customerPhone);
    const safeAddress = sanitizeText(customerAddress);
    const safeNotes = sanitizeText(notes);
    const safePaymentMethod = sanitizeText(paymentMethod).toLowerCase();

    if (!safeName || !safeEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(safeEmail)) {
      return NextResponse.json({ error: 'Valid customer name and email are required.' }, { status: 400 });
    }
    if (!ALLOWED_PAYMENT_METHODS.has(safePaymentMethod)) {
      return NextResponse.json({ error: 'Unsupported payment method.' }, { status: 400 });
    }

    // Aggregate quantities by productId so duplicate line items cannot bypass stock checks
    const aggregatedQuantities = new Map<string, number>();
    for (const item of items) {
      const qty = parseInt(String(item?.quantity), 10);
      if (!item?.productId || typeof item.productId !== 'string' || !Number.isFinite(qty) || qty < 1 || qty > 100) {
        return NextResponse.json({ error: 'Invalid item quantity or product ID.' }, { status: 400 });
      }
      aggregatedQuantities.set(item.productId, (aggregatedQuantities.get(item.productId) || 0) + qty);
    }

    const TAX_RATE = 0.0;
    const orderNumber = `ORD-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

    const order = await prisma.$transaction(async (tx) => {
      let serverSubtotal = 0;
      const resolvedItems: { productId: string; quantity: number; price: number; subtotal: number }[] = [];

      for (const [productId, qty] of Array.from(aggregatedQuantities.entries())) {
        const product = await tx.product.findUnique({ where: { id: productId } });
        if (!product || product.status !== 'active') {
          throw new Error('UNAVAILABLE_PRODUCT:One or more products in your cart are no longer available.');
        }

        // Atomic conditional stock decrement inside transaction (prevents race/oversell)
        const decremented = await tx.product.updateMany({
          where: { id: productId, status: 'active', stock: { gte: qty } },
          data: { stock: { decrement: qty } },
        });
        if (decremented.count === 0) {
          throw new Error(`OUT_OF_STOCK:"${product.name}" is out of stock or has insufficient inventory.`);
        }

        const unitPrice = Math.max(0, Number(product.price));
        const itemSubtotal = unitPrice * qty;
        serverSubtotal += itemSubtotal;

        resolvedItems.push({
          productId: product.id,
          quantity: qty,
          price: unitPrice,
          subtotal: itemSubtotal,
        });
      }

      // Resolve and enforce discount constraints atomically
      let serverDiscountAmount = 0;
      let safeDiscountCode: string | null = null;

      if (discountCode && typeof discountCode === 'string' && discountCode.trim()) {
        safeDiscountCode = sanitizeText(discountCode).toUpperCase();
        const discount = await tx.discountCode.findUnique({ where: { code: safeDiscountCode } });

        if (!discount || !discount.active) {
          throw new Error('INVALID_DISCOUNT:Discount code is invalid or inactive.');
        }
        if (discount.expiresAt && new Date(discount.expiresAt) < new Date()) {
          throw new Error('INVALID_DISCOUNT:Discount code has expired.');
        }
        if (discount.specificEmail && discount.specificEmail.toLowerCase() !== safeEmail) {
          throw new Error('INVALID_DISCOUNT:Discount code is not valid for this email address.');
        }
        if (discount.usageLimit !== null) {
          const incremented = await tx.discountCode.updateMany({
            where: { id: discount.id, timesUsed: { lt: discount.usageLimit } },
            data: { timesUsed: { increment: 1 } },
          });
          if (incremented.count === 0) {
            throw new Error('INVALID_DISCOUNT:Discount code usage limit reached.');
          }
        } else {
          await tx.discountCode.update({
            where: { id: discount.id },
            data: { timesUsed: { increment: 1 } },
          });
        }

        if (discount.discountType === 'percentage') {
          const clampedPct = Math.min(100, Math.max(0, Number(discount.discountAmount)));
          serverDiscountAmount = serverSubtotal * (clampedPct / 100);
        } else {
          serverDiscountAmount = Math.max(0, Math.min(Number(discount.discountAmount), serverSubtotal));
        }
        serverDiscountAmount = Math.max(0, Math.min(serverDiscountAmount, serverSubtotal));
      }

      const serverTax = serverSubtotal * TAX_RATE;
      const serverTotal = Math.max(0, serverSubtotal - serverDiscountAmount + serverTax);

      return tx.order.create({
        data: {
          orderNumber,
          customerName: safeName,
          customerEmail: safeEmail,
          customerPhone: safePhone,
          customerAddress: safeAddress,
          subtotal: serverSubtotal,
          tax: serverTax,
          total: serverTotal,
          discountCode: safeDiscountCode,
          discountAmount: serverDiscountAmount,
          paymentMethod: safePaymentMethod,
          mobileMoneyNumber: sanitizeText(mobileMoneyNumber),
          notes: safeNotes,
          items: {
            create: resolvedItems,
          },
        },
        include: {
          items: { include: { product: true } },
        },
      });
    });

    try {
      await sendEmail({
        to: order.customerEmail,
        ...emailTemplates.orderConfirmation({
          orderNumber: order.orderNumber,
          customerName: order.customerName,
          total: order.total,
          items: order.items.map(i => ({
            name: (i as any).product?.name || 'Product',
            quantity: i.quantity,
            price: i.price,
          })),
          paymentMethod: order.paymentMethod,
        }),
      });

      await sendEmail({
        to: process.env.ADMIN_EMAIL || 'info@itservicesfreetown.com',
        ...emailTemplates.adminOrderNotification({
          orderNumber: order.orderNumber,
          customerName: order.customerName,
          customerPhone: order.customerPhone,
          total: order.total,
          items: order.items.map(i => ({
            name: (i as any).product?.name || 'Product',
            quantity: i.quantity,
          })),
          paymentMethod: order.paymentMethod,
        }),
      });
    } catch (emailError) {
      console.error('[Order Creation] Failed to send notification emails:', emailError);
    }

    captureEmailLead({ email: safeEmail, name: safeName, phone: safePhone, source: 'order' });

    const receiptToken = issueCapabilityToken('order-receipt', order.orderNumber, 30 * 24 * 60 * 60 * 1000);
    return NextResponse.json({ ...order, receiptToken }, { status: 201 });
  } catch (error) {
    const msg = error instanceof Error ? error.message : '';
    if (msg.startsWith('UNAVAILABLE_PRODUCT:') || msg.startsWith('OUT_OF_STOCK:') || msg.startsWith('INVALID_DISCOUNT:')) {
      return NextResponse.json({ error: msg.split(':').slice(1).join(':') }, { status: 400 });
    }
    console.error('Error creating order:', error);
    return NextResponse.json({ error: 'Failed to create order' }, { status: 500 });
  }
}

// GET /api/orders – List orders (admin only)
export async function GET(request: NextRequest) {
  const authError = requireAdmin(request);
  if (authError) return authError;

  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const email = searchParams.get('email');

    const where: any = {};
    if (status) where.orderStatus = status;
    if (email) where.customerEmail = email;

    const orders = await prisma.order.findMany({
      where,
      include: {
        items: { include: { product: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(orders);
  } catch (error) {
    console.error('Error fetching orders:', error);
    return NextResponse.json({ error: 'Failed to fetch orders' }, { status: 500 });
  }
}
