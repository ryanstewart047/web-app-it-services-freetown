import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hasAdminSession } from '@/lib/server/admin-session';
import { verifyCapabilityToken } from '@/lib/server/security';

export const dynamic = 'force-dynamic';

// GET order by order number (requires signed receiptToken or admin session)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const orderNumber = searchParams.get('orderNumber');
    const token = searchParams.get('token');

    if (!orderNumber) {
      return NextResponse.json({ error: 'Order number is required' }, { status: 400 });
    }

    const order = await prisma.order.findFirst({
      where: {
        orderNumber: {
          equals: orderNumber,
          mode: 'insensitive'
        }
      },
      include: {
        items: {
          include: {
            product: {
              select: {
                name: true,
                images: { take: 1, orderBy: { order: 'asc' } }
              }
            }
          }
        }
      }
    });

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    const authorized =
      hasAdminSession(request) ||
      verifyCapabilityToken('order-receipt', order.orderNumber, token);

    if (!authorized) {
      // Return only non-PII status summary if caller lacks receipt capability token
      return NextResponse.json({
        id: order.id,
        orderNumber: order.orderNumber,
        subtotal: order.subtotal,
        tax: order.tax,
        total: order.total,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        orderStatus: order.orderStatus,
        createdAt: order.createdAt,
        restricted: true,
        items: order.items.map(item => ({
          ...item,
          product: {
            name: item.product.name,
            image: item.product.images[0]?.url || '/placeholder-product.jpg'
          }
        }))
      });
    }

    const safeOrder = hasAdminSession(request)
      ? order
      : {
          ...order,
          notes: undefined,
        };

    return NextResponse.json({
      ...safeOrder,
      items: order.items.map(item => ({
        ...item,
        product: {
          name: item.product.name,
          image: item.product.images[0]?.url || '/placeholder-product.jpg'
        }
      }))
    });
  } catch (error) {
    console.error('[Order Lookup API] Error:', error);
    return NextResponse.json({ error: 'Failed to fetch order' }, { status: 500 });
  }
}
