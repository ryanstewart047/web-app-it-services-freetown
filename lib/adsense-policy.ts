/**
 * Shared Google AdSense placement and invalid-traffic protection rules.
 * Keeps ad exclusion paths and allowed hostnames synchronized across SSR head
 * guards, client SPA route transitions, DOM cleanup, and manual ad unit components.
 */

export const ADSENSE_CLIENT_ID = 'ca-pub-9989697800650646'

export const ALLOWED_AD_HOSTNAMES = [
  'www.itservicesfreetown.com',
  'itservicesfreetown.com',
] as const

export const AD_EXCLUDED_EXACT_PATHS = [
  '/offline',
  '/unsubscribe',
  '/articles-viewer',
  '/connect-agent',
  '/favicon-generator',
  '/favicon-png-generator',
  '/pwa-test',
  '/network-test',
  '/loading-demo',
  '/loading-status',
  '/chat-demo',
  '/sound-demo',
  '/animation-test',
] as const

export const AD_EXCLUDED_PREFIXES = [
  '/admin',
  '/admin-panel',
  '/blog/admin',
  '/forum/admin',
  '/forum/auth',
  '/forum/settings',
  '/forum/verify',
  '/ads-admin',
  '/banner-admin',
  '/offer-admin',
  '/partners-admin',
  '/madinaface3bridgeproject/admin',
  '/shirleys/admin',
  '/website-questionnaire/admin',
  '/cart',
  '/checkout',
  '/order-confirmation',
  '/receipt',
  '/loading-',
  '/test-',
  '/offer-',
] as const

function normalizePath(pathname?: string | null): string {
  if (!pathname) return '/'
  const trimmed = pathname.trim().toLowerCase()
  if (trimmed.length > 1 && trimmed.endsWith('/')) {
    return trimmed.slice(0, -1)
  }
  return trimmed || '/'
}

/**
 * Matches all admin panel paths regardless of nesting (e.g. /admin/*, /blog/admin, /*-admin, /admin-panel).
 */
export function isAdminPath(pathname?: string | null): boolean {
  const clean = normalizePath(pathname)
  return (
    /^\/admin(?:$|\/|-)/.test(clean) ||
    /\/admin(?:$|\/)/.test(clean) ||
    /\/[a-z0-9-]+-admin(?:$|\/)/.test(clean)
  )
}

/**
 * Returns true if ads must never be requested, loaded, or rendered on this pathname.
 */
export function isAdExcludedPath(pathname?: string | null): boolean {
  const clean = normalizePath(pathname)
  if (isAdminPath(clean)) return true
  if ((AD_EXCLUDED_EXACT_PATHS as readonly string[]).includes(clean)) {
    return true
  }
  return AD_EXCLUDED_PREFIXES.some(
    (prefix) =>
      clean === prefix ||
      clean.startsWith(`${prefix}/`) ||
      (prefix.endsWith('-') && clean.startsWith(prefix))
  )
}

/**
 * Returns true only for authorized production domain hostnames.
 * Blocks localhost, 127.0.0.1, and preview *.vercel.app URLs from firing live ad requests.
 */
export function isAllowedAdHost(hostname?: string | null): boolean {
  if (!hostname) return false
  return (ALLOWED_AD_HOSTNAMES as readonly string[]).includes(hostname.toLowerCase())
}

/**
 * Returns true when running as a top-level browsing context (not embedded in an iframe preview).
 */
export function isTopLevelAdContext(): boolean {
  if (typeof window === 'undefined') return true
  try {
    if (window.self !== window.top) return false
    if (window.location.search.includes('iframe=1')) return false
    return true
  } catch {
    return false
  }
}

/**
 * Combines route, hostname, and framing checks for client ad rendering.
 */
export function shouldAllowAds(pathname?: string | null): boolean {
  if (isAdExcludedPath(pathname)) return false
  if (typeof window === 'undefined') return false
  if (!isAllowedAdHost(window.location.hostname)) return false
  if (!isTopLevelAdContext()) return false
  return true
}

/**
 * Generates an inline <head> script that:
 * 1) Blocks AdSense on ALL admin panels, excluded utility paths, preview hosts, and iframes
 *    WITHOUT ever loading adsbygoogle.js into the page (preventing Auto Ads / Vignettes / Anchors).
 * 2) Dynamically injects adsbygoogle.js ONLY on eligible public top-level production pages.
 */
export function getAdSenseHeadGuardScript(): string {
  const hostsJson = JSON.stringify(ALLOWED_AD_HOSTNAMES)
  const exactJson = JSON.stringify(AD_EXCLUDED_EXACT_PATHS)
  const prefixesJson = JSON.stringify(AD_EXCLUDED_PREFIXES)
  const clientJson = JSON.stringify(ADSENSE_CLIENT_ID)

  return `(function(){try{var h=window.location.hostname.toLowerCase();var p=(window.location.pathname||'/').trim().toLowerCase();if(p.length>1&&p.endsWith('/'))p=p.slice(0,-1);var allowed=${hostsJson};var exact=${exactJson};var prefixes=${prefixesJson};var framed=window.self!==window.top||window.location.search.indexOf('iframe=1')!==-1;var admin=/^\\/admin(?:$|\\/|-)|\\/admin(?:$|\\/)|\\/[a-z0-9-]+-admin(?:$|\\/)/.test(p);var excluded=admin||exact.indexOf(p)!==-1||prefixes.some(function(x){return p===x||p.indexOf(x+'/')===0||(x.slice(-1)==='-'&&p.indexOf(x)===0);});if(allowed.indexOf(h)===-1||framed||excluded){document.documentElement.setAttribute('data-ads-blocked','1');window.adsbygoogle=window.adsbygoogle||[];window.adsbygoogle.pauseAdRequests=1;return;}document.documentElement.removeAttribute('data-ads-blocked');var s=document.createElement('script');s.async=true;s.crossOrigin='anonymous';s.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+${clientJson};document.head.appendChild(s);}catch(e){document.documentElement.setAttribute('data-ads-blocked','1');window.adsbygoogle=window.adsbygoogle||[];window.adsbygoogle.pauseAdRequests=1;}})();`
}
