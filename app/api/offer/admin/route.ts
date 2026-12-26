import { NextRequest, NextResponse } from 'next/server'
import { getOfferForAdmin } from '@/lib/offer-storage'
import { requireAdmin } from '@/lib/admin-guard'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const authError = requireAdmin(request)
  if (authError) return authError

  try {
    const offer = await getOfferForAdmin()
    
    return NextResponse.json({ 
      success: true, 
      offer 
    })
  } catch (error) {
    console.error('Error in offer admin API:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch offer' },
      { status: 500 }
    )
  }
}
