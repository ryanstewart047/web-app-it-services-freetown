import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const PROTECTED_ADMIN_PREFIXES = [
  '/admin/bookings',
  '/admin/products',
  '/admin/orders',
  '/admin/categories',
  '/admin/email-leads',
  '/admin/email-marketing',
  '/admin/newsletter',
  '/admin/facebook-auto-post',
  '/admin/social-sharing',
  '/admin/discount-codes',
  '/admin/add-product',
  '/admin/surprise-reveals',
  '/admin/invoices',
  '/admin/careers',
  '/admin/on-demand',
  '/admin/legal-documents',
  '/admin/track-record',
  '/admin/remote-support',
  '/offer-admin',
  '/ads-admin',
  '/banner-admin',
  '/partners-admin',
];

const encoder = new TextEncoder();

async function getEdgeSigningKeyBytes(): Promise<Uint8Array | null> {
  const candidates = [
    process.env.SESSION_SECRET,
    process.env.ADMIN_SESSION_SECRET,
    process.env.JWT_SECRET,
    process.env.ADMIN_PASSWORD_HASH,
    process.env.VAPID_PRIVATE_KEY,
    process.env.SMTP_PASS,
    process.env.DATABASE_URL,
  ].filter((v): v is string => typeof v === 'string' && v.trim().length > 0);

  if (candidates.length === 0) return null;

  const digest = await crypto.subtle.digest(
    'SHA-256',
    encoder.encode(`bridgetech-signing-v1:${candidates.join('|')}`)
  );
  // Node createHmac accepts the 64-char hex string as UTF-8 key bytes; derive matching UTF-8 hex key
  const hex = Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return encoder.encode(hex);
}

async function verifyAdminCookieEdge(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 4 || parts[0] !== 'adm1') return false;

  const [, nonceHex, expMsHex, sigHex] = parts;
  if (!/^[a-f0-9]{32}$/.test(nonceHex) || !/^[a-f0-9]{8,16}$/.test(expMsHex) || !/^[a-f0-9]{64}$/.test(sigHex)) {
    return false;
  }

  const expMs = parseInt(expMsHex, 16);
  if (!Number.isFinite(expMs) || Date.now() > expMs) {
    return false;
  }

  const keyBytes = await getEdgeSigningKeyBytes();
  if (!keyBytes) {
    // If edge runtime has zero env vars (e.g. local fallback), defer final strict check to Node API routes
    return false;
  }

  try {
    const cryptoKey = await crypto.subtle.importKey(
      'raw',
      keyBytes.buffer as ArrayBuffer,
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
    const mac = await crypto.subtle.sign(
      'HMAC',
      cryptoKey,
      encoder.encode(`admin-session:v1:${nonceHex}:${expMsHex}`).buffer as ArrayBuffer
    );
    const expectedHex = Array.from(new Uint8Array(mac))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');

    if (sigHex.length !== expectedHex.length) return false;
    let diff = 0;
    for (let i = 0; i < sigHex.length; i++) {
      diff |= sigHex.charCodeAt(i) ^ expectedHex.charCodeAt(i);
    }
    return diff === 0;
  } catch {
    return false;
  }
}

export async function middleware(request: NextRequest) {
  const { hostname, pathname, protocol } = request.nextUrl;

  const isProtectedAdminPath = PROTECTED_ADMIN_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix + '/')
  );

  if (isProtectedAdminPath) {
    const sessionToken = request.cookies.get('admin_session')?.value;
    const isAuthenticated = await verifyAdminCookieEdge(sessionToken);
    if (!isAuthenticated) {
      const loginUrl = new URL('/admin', request.url);
      return NextResponse.redirect(loginUrl, 302);
    }
  }

  // Enforce HTTPS in production only
  if (
    process.env.NODE_ENV === 'production' &&
    protocol === 'http:' &&
    !process.env.DOCKER_ENV &&
    hostname !== 'localhost' &&
    hostname !== '127.0.0.1' &&
    !hostname.endsWith('.localhost')
  ) {
    const secureUrl = new URL(request.url);
    secureUrl.protocol = 'https:';
    return NextResponse.redirect(secureUrl, 308);
  }

  if (pathname !== '/' && pathname.endsWith('/')) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(0, -1);
    return NextResponse.redirect(url, 301);
  }

  if (pathname.endsWith('.html')) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.replace('.html', '');
    return NextResponse.redirect(url, 301);
  }

  const lowercasePath = pathname.toLowerCase();
  if (pathname !== lowercasePath && !pathname.startsWith('/api/') && !pathname.startsWith('/_next/')) {
    const url = request.nextUrl.clone();
    url.pathname = lowercasePath;
    return NextResponse.redirect(url, 301);
  }

  const lowValueExactPaths = [
    '/admin',
    '/ads-admin',
    '/banner-admin',
    '/checkout',
    '/cart',
    '/loading-demo',
    '/loading-status',
    '/network-test',
    '/offer-test',
    '/test-offer',
    '/test-ads',
    '/offer-debug',
    '/chat-demo',
    '/sound-demo',
    '/animation-test',
    '/favicon-generator',
    '/favicon-png-generator',
    '/blog/admin',
    '/forum/admin',
    '/forum/settings',
    '/forum/verify',
    '/madinaface3bridgeproject/admin',
    '/offer-admin',
    '/partners-admin',
    '/shirleys/admin',
    '/website-questionnaire/admin',
    '/admin-panel',
    '/receipt',
    '/unsubscribe',
    '/articles-viewer',
    '/connect-agent',
    '/offline',
  ];

  const lowValuePrefixPaths = [
    '/admin/',
    '/api/',
    '/forum/admin/',
    '/forum/auth/',
    '/order-confirmation/',
    '/pwa-test',
    '/loading-',
    '/test-',
    '/debug',
  ];

  const lowValueSuffixPaths = ['-test'];

  const isLowValuePath =
    lowValueExactPaths.includes(pathname) ||
    lowValuePrefixPaths.some((prefix) => pathname.startsWith(prefix)) ||
    lowValueSuffixPaths.some((suffix) => pathname.endsWith(suffix));

  const response = NextResponse.next();

  if (isLowValuePath) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
  }

  return response;
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|ads\\.txt|robots\\.txt|sitemap\\.xml|news-sitemap\\.xml|rss\\.xml|feed\\.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
};
