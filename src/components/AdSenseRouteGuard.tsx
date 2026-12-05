'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { shouldAllowAds } from '@/lib/adsense-policy'

/**
 * Synchronizes Google AdSense request pausing across client-side Next.js route changes
 * so navigating onto excluded pages (admin, cart, checkout, receipts, test pages)
 * immediately halts outgoing ad requests.
 */
export default function AdSenseRouteGuard() {
  const pathname = usePathname()

  useEffect(() => {
    if (typeof window === 'undefined') return
    const adsbygoogle = ((window as any).adsbygoogle = (window as any).adsbygoogle || [])
    adsbygoogle.pauseAdRequests = shouldAllowAds(pathname) ? 0 : 1
  }, [pathname])

  return null
}
