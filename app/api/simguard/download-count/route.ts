import { NextResponse } from 'next/server'
import { prisma } from '../../../../lib/prisma'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const clickCount = await prisma.analyticsVisitor.count({
      where: { page: '/simguard', source: 'simguard-download-button' },
    })

    return NextResponse.json(
      { clickCount },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  } catch (error) {
    console.error('Unable to load SimGuard download count', error)
    return NextResponse.json({ error: 'Download count is temporarily unavailable' }, { status: 503 })
  }
}
