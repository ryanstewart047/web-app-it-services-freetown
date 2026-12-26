import crypto from 'crypto';
import dns from 'dns/promises';
import net from 'net';
import path from 'path';
import { NextRequest } from 'next/server';

const CANONICAL_APP_URL = (process.env.NEXT_PUBLIC_APP_URL || 'https://www.itservicesfreetown.com').replace(/\/+$/, '');

const globalSecurityState = globalThis as unknown as {
  __btEphemeralSigningKey?: string;
};

/**
 * Derives a stable per-deployment server signing secret from environment secrets.
 * Falls back to a random per-process key (never a static hardcoded string) if zero env secrets exist.
 */
export function getServerSigningSecret(): string {
  const candidates = [
    process.env.SESSION_SECRET,
    process.env.ADMIN_SESSION_SECRET,
    process.env.JWT_SECRET,
    process.env.ADMIN_PASSWORD_HASH,
    process.env.VAPID_PRIVATE_KEY,
    process.env.SMTP_PASS,
    process.env.DATABASE_URL,
  ].filter((v): v is string => typeof v === 'string' && v.trim().length > 0);

  if (candidates.length > 0) {
    return crypto
      .createHash('sha256')
      .update(`bridgetech-signing-v1:${candidates.join('|')}`)
      .digest('hex');
  }

  if (!globalSecurityState.__btEphemeralSigningKey) {
    globalSecurityState.__btEphemeralSigningKey = crypto.randomBytes(32).toString('hex');
  }
  return globalSecurityState.__btEphemeralSigningKey;
}

/**
 * Constant-time string comparison safe across unequal lengths.
 */
export function safeCompareStrings(value: string, expected: string): boolean {
  const a = Buffer.from(value, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Builds canonical app URL using trusted env config rather than request Host/Origin headers.
 */
export function getTrustedAppUrl(pathname = ''): string {
  if (!pathname) return CANONICAL_APP_URL;
  const normalized = pathname.startsWith('/') ? pathname : `/${pathname}`;
  return `${CANONICAL_APP_URL}${normalized}`;
}

/**
 * Issues a scoped, HMAC-SHA256 signed capability/receipt token.
 */
export function issueCapabilityToken(scope: string, subject: string, ttlMs = 7 * 24 * 60 * 60 * 1000): string {
  const exp = Date.now() + ttlMs;
  const nonce = crypto.randomBytes(8).toString('hex');
  const payloadB64 = Buffer.from(`${scope}|${subject}|${exp}|${nonce}`, 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getServerSigningSecret())
    .update(`cap:${scope}:${payloadB64}`)
    .digest('hex');
  return `${payloadB64}.${sig}`;
}

/**
 * Verifies a scoped HMAC-SHA256 signed capability/receipt token.
 */
export function verifyCapabilityToken(scope: string, subject: string, token: string | null | undefined): boolean {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payloadB64, sig] = parts;
  if (!payloadB64 || !/^[a-f0-9]{64}$/.test(sig)) return false;

  const expectedSig = crypto
    .createHmac('sha256', getServerSigningSecret())
    .update(`cap:${scope}:${payloadB64}`)
    .digest('hex');

  if (!safeCompareStrings(sig, expectedSig)) return false;

  try {
    const decoded = Buffer.from(payloadB64, 'base64url').toString('utf8');
    const [tokenScope, tokenSubject, expStr] = decoded.split('|');
    const exp = Number(expStr);
    if (tokenScope !== scope || tokenSubject !== subject || !Number.isFinite(exp)) {
      return false;
    }
    return Date.now() <= exp;
  } catch {
    return false;
  }
}

/**
 * Extracts best-effort client IP for rate limiting & security logging.
 */
export function getRequestIp(request: NextRequest | Request): string {
  const h = request.headers;
  return (
    h.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    h.get('x-real-ip')?.trim() ||
    h.get('cf-connecting-ip')?.trim() ||
    'unknown'
  );
}

/**
 * Checks if an IPv4 or IPv6 address belongs to private, loopback, link-local, or reserved ranges.
 */
export function isPrivateOrReservedIp(ipInput: string): boolean {
  const ip = ipInput.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!ip) return true;

  // Handle IPv4-mapped IPv6 addresses like ::ffff:127.0.0.1 or ::ffff:7f00:1
  if (ip.startsWith('::ffff:')) {
    const v4Part = ip.slice(7);
    if (net.isIPv4(v4Part)) {
      return isPrivateOrReservedIp(v4Part);
    }
    const hexGroups = v4Part.split(':');
    if (hexGroups.length === 2) {
      const hi = parseInt(hexGroups[0], 16);
      const lo = parseInt(hexGroups[1], 16);
      if (!Number.isNaN(hi) && !Number.isNaN(lo)) {
        const reconstructed = `${(hi >> 8) & 255}.${hi & 255}.${(lo >> 8) & 255}.${lo & 255}`;
        return isPrivateOrReservedIp(reconstructed);
      }
    }
  }

  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map((n) => parseInt(n, 10));
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return true;
    const [a, b, c] = parts;

    if (a === 0) return true; // 0.0.0.0/8 ("this host")
    if (a === 10) return true; // 10.0.0.0/8 RFC1918
    if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT / Alibaba IMDS
    if (a === 127) return true; // 127.0.0.0/8 loopback
    if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local & cloud IMDS
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 RFC1918
    if (a === 192 && b === 0 && (c === 0 || c === 2)) return true; // IETF / TEST-NET
    if (a === 192 && b === 168) return true; // 192.168.0.0/16 RFC1918
    if (a === 198 && (b === 18 || b === 19)) return true; // benchmark
    if (a >= 224) return true; // multicast & reserved
    return false;
  }

  if (net.isIPv6(ip)) {
    if (ip === '::' || ip === '::1') return true;
    // Strip zone ID if present
    const cleanV6 = ip.split('%')[0];
    const firstHex = parseInt(cleanV6.split(':')[0] || '0', 16);
    // fc00::/7 (ULA), fe80::/10 (link-local), ff00::/8 (multicast)
    if ((firstHex & 0xfe00) === 0xfc00) return true;
    if ((firstHex & 0xffc0) === 0xfe80) return true;
    if ((firstHex & 0xff00) === 0xff00) return true;
    if (cleanV6.startsWith('100::') || cleanV6.startsWith('2001:db8:')) return true;
    return false;
  }

  return true;
}

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'metadata',
  'metadata.google.internal',
  'metadata.goog',
  '169.254.169.254',
  '100.100.100.200',
]);

/**
 * Validates that an external URL is strictly HTTP(S), not pointing at internal hostnames or private IPs,
 * and (in Node.js runtime) resolves DNS to ensure it does not point at private/metadata IPs.
 */
export async function validateSafeExternalUrl(
  rawUrl: string,
  options: { skipDnsLookup?: boolean; allowedHosts?: string[] } = {}
): Promise<URL | null> {
  if (!rawUrl || typeof rawUrl !== 'string') return null;

  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
  if (parsed.username || parsed.password) return null;

  const host = parsed.hostname.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return null;
  if (BLOCKED_HOSTNAMES.has(host)) return null;
  if (host.endsWith('.local') || host.endsWith('.internal') || host.endsWith('.localhost')) return null;

  if (options.allowedHosts && options.allowedHosts.length > 0) {
    const matched = options.allowedHosts.some((allowed) => host === allowed || host.endsWith(`.${allowed}`));
    if (!matched) return null;
  }

  if (net.isIP(host)) {
    if (isPrivateOrReservedIp(host)) return null;
    return parsed;
  }

  // Also reject non-canonical decimal/hex/octal single-token hostnames (e.g. 2130706433, 0x7f000001)
  if (/^(0x[0-9a-f]+|0[0-7]+|\d+)$/i.test(host)) {
    return null;
  }

  if (!options.skipDnsLookup && typeof dns?.lookup === 'function') {
    try {
      const records = await dns.lookup(host, { all: true, verbatim: true });
      if (!records || records.length === 0) return null;
      for (const rec of records) {
        if (isPrivateOrReservedIp(rec.address)) {
          return null;
        }
      }
    } catch {
      return null;
    }
  }

  return parsed;
}

/**
 * Performs an SSRF-safe server-side HTTP fetch with hop-by-hop redirect validation.
 */
export async function safeServerFetch(
  rawUrl: string,
  init: RequestInit & { timeoutMs?: number; maxRedirects?: number; skipDnsLookup?: boolean; allowedHosts?: string[] } = {}
): Promise<Response> {
  const { timeoutMs = 10000, maxRedirects = 3, skipDnsLookup, allowedHosts, ...fetchInit } = init;
  let currentUrl = rawUrl;

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const safeUrl = await validateSafeExternalUrl(currentUrl, { skipDnsLookup, allowedHosts });
    if (!safeUrl) {
      throw new Error('Blocked unsafe or private destination URL');
    }

    const res = await fetch(safeUrl.toString(), {
      ...fetchInit,
      redirect: 'manual',
      signal: fetchInit.signal || AbortSignal.timeout(timeoutMs),
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location) {
        throw new Error('Redirect response missing location');
      }
      currentUrl = new URL(location, safeUrl).toString();
      continue;
    }

    return res;
  }

  throw new Error('Too many redirects');
}

/**
 * Safely resolves a relative path under `/public` (and optional subdir), rejecting path traversal (`..`).
 */
export function resolveSafePublicPath(relativePath: string, allowedSubdir = ''): string | null {
  const baseDir = path.resolve(process.cwd(), 'public', allowedSubdir);
  const cleaned = relativePath.replace(/^\/+/, '');
  const resolved = path.resolve(baseDir, cleaned);
  if (resolved !== baseDir && !resolved.startsWith(baseDir + path.sep)) {
    return null;
  }
  return resolved;
}

/**
 * Escapes HTML metacharacters for safe embedding into emails or templates.
 */
export function escapeHtml(input: unknown): string {
  if (input === null || input === undefined) return '';
  return String(input)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Sanitizes rich HTML content rendered in blog posts, forum topics/replies, and email previews
 * to eliminate XSS payloads (`<script>`, `<iframe>`, `<svg>`, `on*`, `javascript:`, etc.)
 * while keeping formatting, links, tables, and raster images intact.
 */
export function sanitizeHtmlContent(rawHtml: unknown): string {
  if (typeof rawHtml !== 'string' || !rawHtml.trim()) return '';

  let html = rawHtml;

  // Strip dangerous executable/embedding containers and their contents
  const blockedPairedTags = [
    'script',
    'iframe',
    'object',
    'embed',
    'applet',
    'svg',
    'math',
    'style',
    'link',
    'meta',
    'base',
    'form',
    'input',
    'button',
    'textarea',
    'select',
    'noscript',
  ];

  for (const tag of blockedPairedTags) {
    const pairedRe = new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}>`, 'gi');
    const selfClosingRe = new RegExp(`<\\/?${tag}\\b[^>]*\\/?>`, 'gi');
    html = html.replace(pairedRe, '').replace(selfClosingRe, '');
  }

  // Strip event handler attributes (`onload=`, `onerror=`, `onclick=`, etc.) and `srcdoc`
  html = html.replace(/\s+on[a-z0-9_-]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  html = html.replace(/\s+srcdoc\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');

  // Neutralize dangerous URI schemes inside href/src/action/poster/formaction/xlink:href attributes
  html = html.replace(
    /\b(href|src|poster|action|formaction|xlink:href)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi,
    (_match, attr: string, dq?: string, sq?: string, bare?: string) => {
      const rawVal = (dq ?? sq ?? bare ?? '').trim();
      const decodedForCheck = rawVal.replace(/[\u0000-\u0020]+/g, '').toLowerCase();

      if (
        decodedForCheck.startsWith('javascript:') ||
        decodedForCheck.startsWith('vbscript:') ||
        decodedForCheck.startsWith('data:text/html') ||
        decodedForCheck.startsWith('data:image/svg')
      ) {
        return `${attr}="#"`;
      }

      if (attr.toLowerCase() === 'href') {
        const isSafeHref =
          decodedForCheck.startsWith('http://') ||
          decodedForCheck.startsWith('https://') ||
          decodedForCheck.startsWith('mailto:') ||
          decodedForCheck.startsWith('tel:') ||
          decodedForCheck.startsWith('/') ||
          decodedForCheck.startsWith('#');
        if (!isSafeHref) return `${attr}="#"`;
      }

      if (attr.toLowerCase() === 'src' || attr.toLowerCase() === 'poster') {
        const isSafeRasterDataUrl = /^data:image\/(?:png|jpeg|jpg|webp|gif|avif);base64,/i.test(decodedForCheck);
        const isSafeVideoDataUrl = /^data:video\/(?:mp4|webm|ogg);base64,/i.test(decodedForCheck);
        const isSafeMediaSrc =
          decodedForCheck.startsWith('http://') ||
          decodedForCheck.startsWith('https://') ||
          decodedForCheck.startsWith('/') ||
          isSafeRasterDataUrl ||
          isSafeVideoDataUrl;
        if (!isSafeMediaSrc) return `${attr}=""`;
      }

      const escapedVal = rawVal.replace(/"/g, '&quot;');
      return `${attr}="${escapedVal}"`;
    }
  );

  // Strip dangerous CSS constructs (`expression(...)`, `url(javascript:...)`, `@import`) inside inline style attributes
  html = html.replace(
    /\bstyle\s*=\s*(?:"([^"]*)"|'([^']*)')/gi,
    (_m, dq?: string, sq?: string) => {
      const styleVal = (dq ?? sq ?? '').trim();
      if (/expression\s*\(|javascript:|vbscript:|@import|-moz-binding|behavior\s*:/i.test(styleVal)) {
        return '';
      }
      return `style="${styleVal.replace(/"/g, '&quot;')}"`;
    }
  );

  return html;
}

/**
 * Detects a safe raster image or video format from binary magic bytes (rejecting SVG/HTML polyglots).
 */
export function detectSafeMediaExtension(buffer: Buffer, kind: 'image' | 'video'): string | null {
  if (!buffer || buffer.length < 12) return null;

  if (kind === 'image') {
    // Reject text/HTML/SVG payloads explicitly
    const headAscii = buffer.subarray(0, 256).toString('utf8').trimStart().toLowerCase();
    if (headAscii.startsWith('<svg') || headAscii.startsWith('<?xml') || headAscii.startsWith('<!doctype') || headAscii.startsWith('<html') || headAscii.startsWith('<script')) {
      return null;
    }

    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    ) {
      return 'png';
    }
    // JPEG: FF D8 FF
    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
      return 'jpg';
    }
    // GIF: GIF87a / GIF89a
    const gifHeader = buffer.subarray(0, 6).toString('ascii');
    if (gifHeader === 'GIF87a' || gifHeader === 'GIF89a') {
      return 'gif';
    }
    // WebP: RIFF....WEBP
    if (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    ) {
      return 'webp';
    }
    return null;
  }

  // Video formats
  // MP4 / MOV: 'ftyp' at bytes 4..8
  if (buffer.subarray(4, 8).toString('ascii') === 'ftyp') {
    const brand = buffer.subarray(8, 12).toString('ascii').toLowerCase();
    if (brand === 'qt  ') return 'mov';
    return 'mp4';
  }
  // WebM / MKV: EBML header 1A 45 DF A3
  if (buffer[0] === 0x1a && buffer[1] === 0x45 && buffer[2] === 0xdf && buffer[3] === 0xa3) {
    return 'webm';
  }
  // OGG: OggS
  if (buffer.subarray(0, 4).toString('ascii') === 'OggS') {
    return 'ogv';
  }
  return null;
}
