'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { ADSENSE_CLIENT_ID, shouldAllowAds } from '@/lib/adsense-policy'

/**
 * Synchronizes Google AdSense protection across client-side Next.js route changes:
 * - On admin panels or excluded pages: pauses ad requests, marks `data-ads-blocked="1"`,
 *   and removes any Auto Ads / manual AdSense DOM elements so zero ads remain clickable.
 * - On eligible public pages: ensures adsbygoogle.js is loaded and unpaused.
 */
export default function AdSenseRouteGuard() {
  const pathname = usePathname()

  useEffect(() => {
    if (typeof window === 'undefined') return
    const allowed = shouldAllowAds(pathname)
    const adsbygoogle = ((window as any).adsbygoogle = (window as any).adsbygoogle || [])

    if (!allowed) {
      document.documentElement.setAttribute('data-ads-blocked', '1')
      adsbygoogle.pauseAdRequests = 1
      // Purge any previously injected Auto Ads, vignettes, anchor bars, or ad slots
      document
        .querySelectorAll(
          '.google-auto-placed, .adsense-container, ins.adsbygoogle, iframe[id^="aswift_"], iframe[id^="google_esf"], div[id^="google_ads_iframe"]'
        )
        .forEach((node) => node.remove())
      return
    }

    document.documentElement.removeAttribute('data-ads-blocked')
    adsbygoogle.pauseAdRequests = 0

    const existingScript = document.querySelector(
      'script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]'
    )
    if (!existingScript) {
      const script = document.createElement('script')
      script.async = true
      script.crossOrigin = 'anonymous'
      script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT_ID}`
      document.head.appendChild(script)
    }
  }, [pathname])

  return null
}
