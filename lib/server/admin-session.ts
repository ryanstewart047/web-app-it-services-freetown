import crypto from 'crypto';
import { NextRequest } from 'next/server';
import { getServerSigningSecret, safeCompareStrings } from '@/lib/server/security';

const SESSION_PREFIX = 'adm1';

// In-memory revocation registry (also checks HMAC expiry and signature for multi-instance safety)
const revokedTokens = new Set<string>();

function signAdminPayload(nonceHex: string, expMsHex: string): string {
  return crypto
    .createHmac('sha256', getServerSigningSecret())
    .update(`admin-session:v1:${nonceHex}:${expMsHex}`)
    .digest('hex');
}

/**
 * Issues a signed stateless admin session token: `<nonceHex>.<expMsHex>.<sigHex>`.
 */
export function createSignedAdminSessionToken(ttlMs = 24 * 60 * 60 * 1000): string {
  const nonceHex = crypto.randomBytes(16).toString('hex');
  const expMsHex = (Date.now() + ttlMs).toString(16);
  const sigHex = signAdminPayload(nonceHex, expMsHex);
  return `${SESSION_PREFIX}.${nonceHex}.${expMsHex}.${sigHex}`;
}

export function registerSessionToken(_token: string, _expiresAt: number) {
  // Tokens are self-contained and HMAC-signed; explicit registration kept for compatibility.
}

/**
 * Verifies an admin_session cookie cryptographically.
 * Rejects forged arbitrary 64-char hex strings and expired/revoked tokens.
 */
export function verifySessionToken(token: string): boolean {
  if (!token || typeof token !== 'string') {
    return false;
  }
  if (revokedTokens.has(token)) {
    return false;
  }

  const parts = token.split('.');
  if (parts.length !== 4 || parts[0] !== SESSION_PREFIX) {
    return false;
  }

  const [, nonceHex, expMsHex, sigHex] = parts;
  if (!/^[a-f0-9]{32}$/.test(nonceHex) || !/^[a-f0-9]{8,16}$/.test(expMsHex) || !/^[a-f0-9]{64}$/.test(sigHex)) {
    return false;
  }

  const expMs = parseInt(expMsHex, 16);
  if (!Number.isFinite(expMs) || Date.now() > expMs) {
    return false;
  }

  const expectedSig = signAdminPayload(nonceHex, expMsHex);
  return safeCompareStrings(sigHex, expectedSig);
}

export function revokeSessionToken(token: string) {
  if (token) {
    revokedTokens.add(token);
    if (revokedTokens.size > 5000) {
      const oldest = revokedTokens.values().next().value;
      if (oldest) revokedTokens.delete(oldest);
    }
  }
}

/**
 * Checks if the request has a cryptographically valid admin_session cookie.
 */
export function hasAdminSession(request: NextRequest): boolean {
  const sessionToken = request.cookies.get('admin_session')?.value;
  return !!sessionToken && verifySessionToken(sessionToken);
}

/**
 * Checks Bearer / ?secret= against CRON_SECRET when configured.
 */
export function hasCronSecret(request: NextRequest): boolean {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    return false;
  }
  const authHeader = request.headers.get('authorization') || '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const queryToken = request.nextUrl?.searchParams?.get('secret') || '';

  return (
    (bearerToken.length > 0 && safeCompareStrings(bearerToken, cronSecret)) ||
    (queryToken.length > 0 && safeCompareStrings(queryToken, cronSecret))
  );
}

/**
 * Vercel Cron invokes scheduled endpoints with `User-Agent: vercel-cron/1.0` and `x-vercel-cron: 1`.
 * Only accepts that signal when `CRON_SECRET` is not configured.
 */
export function hasVercelCronTrigger(request: NextRequest): boolean {
  const ua = request.headers.get('user-agent') || '';
  const vercelCronHeader = request.headers.get('x-vercel-cron');
  return ua === 'vercel-cron/1.0' || vercelCronHeader === '1';
}

/**
 * Checks if the request is authorized for protected automation/cron tasks:
 * - Valid signed admin_session cookie (manual triggers from the Admin UI)
 * - Matching CRON_SECRET (Bearer header or ?secret=)
 * - Official Vercel Cron request (`vercel-cron/1.0` / `x-vercel-cron: 1`) when CRON_SECRET is unset
 */
export function canRunProtectedAutomation(request: NextRequest): boolean {
  if (hasAdminSession(request)) {
    return true;
  }
  if (hasCronSecret(request)) {
    return true;
  }
  if (!process.env.CRON_SECRET && hasVercelCronTrigger(request)) {
    return true;
  }
  return false;
}
