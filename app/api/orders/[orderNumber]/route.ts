import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hasAdminSession } from '@/lib/server/admin-session';
import { verifyCapabilityToken } from '@/lib/server/security';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: { orderNumber: string } }
) {
  try {
    const { orderNumber } = params;
    const token = new URL(request.url).searchParams.get('token');

    const order = await prisma.order.findUnique({
      where: { orderNumber },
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
      return NextResponse.json(
        { error: 'Unauthorized: a valid receipt token or admin session is required to view full order details.' },
        { status: 401 }
      );
    }

    // Never expose raw internal notes (which may contain legacy license keys) unless admin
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
    console.error('[Order API] Error fetching order:', error);
    return NextResponse.json({ error: 'Failed to fetch order' }, { status: 500 });
  }
}
