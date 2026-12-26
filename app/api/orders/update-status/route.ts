import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin-guard';

export const dynamic = 'force-dynamic';

// POST endpoint to update order status – ADMIN ONLY (transactional stock updates)
export async function POST(request: NextRequest) {
  const authError = requireAdmin(request);
  if (authError) return authError;

  try {
    const body = await request.json();
    const { orderId, status } = body;

    if (!orderId || !status) {
      return NextResponse.json({ error: 'Order ID and status are required' }, { status: 400 });
    }

    const validStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return NextResponse.json({ error: 'Invalid status value' }, { status: 400 });
    }

    const updatedOrder = await prisma.$transaction(async (tx) => {
      const currentOrder = await tx.order.findUnique({
        where: { id: orderId },
        include: { items: true },
      });

      if (!currentOrder) {
        return null;
      }

      if (status === 'cancelled' && currentOrder.orderStatus !== 'cancelled') {
        const res = await tx.order.updateMany({
          where: { id: orderId, orderStatus: { not: 'cancelled' } },
          data: { orderStatus: status },
        });
        if (res.count > 0) {
          for (const item of currentOrder.items) {
            await tx.product.update({
              where: { id: item.productId },
              data: { stock: { increment: item.quantity } },
            });
          }
        }
      } else if (currentOrder.orderStatus === 'cancelled' && status !== 'cancelled') {
        const res = await tx.order.updateMany({
          where: { id: orderId, orderStatus: 'cancelled' },
          data: { orderStatus: status },
        });
        if (res.count > 0) {
          for (const item of currentOrder.items) {
            await tx.product.update({
              where: { id: item.productId },
              data: { stock: { decrement: item.quantity } },
            });
          }
        }
      } else {
        await tx.order.update({
          where: { id: orderId },
          data: { orderStatus: status },
        });
      }

      return tx.order.findUnique({ where: { id: orderId } });
    });

    if (!updatedOrder) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, order: updatedOrder });
  } catch (error) {
    console.error('[Order Status Update] Error:', error);
    return NextResponse.json({ error: 'Failed to update order status' }, { status: 500 });
  }
}
