import { NextResponse } from 'next/server'
import { prisma } from '../../../../lib/prisma'

export const dynamic = 'force-dynamic'

export async function POST() {
  try {
    await prisma.analyticsVisitor.create({
      data: {
        sessionId: 'simguard-download-button',
        page: '/simguard',
        source: 'simguard-download-button',
        referrer: '',
        userAgent: '',
        country: '',
        device: '',
      },
    })

    const clickCount = await prisma.analyticsVisitor.count({
      where: { page: '/simguard', source: 'simguard-download-button' },
    })

    return NextResponse.json(
      { clickCount },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  } catch (error) {
    console.error('Unable to record SimGuard download click', error)
    return NextResponse.json({ error: 'Download count is temporarily unavailable' }, { status: 503 })
  }
}
