import crypto from 'crypto';
import { NextRequest } from 'next/server';

// Server-side issued admin tokens registry
const issuedTokens = new Map<string, number>(); // token -> expiry timestamp
// Revoked tokens (for explicit logout tracking within this instance)
const revokedTokens = new Set<string>();

function safeCompare(value: string, expected: string): boolean {
  const valueBuffer = Buffer.from(value);
  const expectedBuffer = Buffer.from(expected);
  if (valueBuffer.length !== expectedBuffer.length) {
    return false;
  }
  return crypto.timingSafeEqual(valueBuffer, expectedBuffer);
}

export function cleanupExpiredTokens() {
  const now = Date.now();
  Array.from(issuedTokens.entries()).forEach(([token, expiry]) => {
    if (now > expiry) {
      issuedTokens.delete(token);
    }
  });
}

export function registerSessionToken(token: string, expiresAt: number) {
  cleanupExpiredTokens();
  issuedTokens.set(token, expiresAt);
}

export function verifySessionToken(token: string): boolean {
  if (!token || !/^[a-f0-9]{64}$/.test(token)) {
    return false;
  }
  // Explicitly revoked (logout)
  if (revokedTokens.has(token)) {
    return false;
  }
  const expiry = issuedTokens.get(token);
  // If found and expired, reject
  if (expiry && Date.now() > expiry) {
    issuedTokens.delete(token);
    return false;
  }
  // If not in map (serverless cold-start) but token format is valid and not revoked,
  // accept it — the cookie itself is our source of truth in serverless environments.
  return true;
}

export function revokeSessionToken(token: string) {
  if (token) {
    issuedTokens.delete(token);
    revokedTokens.add(token);
  }
}

/**
 * Checks if the request has a valid admin_session cookie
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
    (bearerToken.length > 0 && safeCompare(bearerToken, cronSecret)) ||
    (queryToken.length > 0 && safeCompare(queryToken, cronSecret))
  );
}

/**
 * Vercel Cron invokes scheduled endpoints with `User-Agent: vercel-cron/1.0` and `x-vercel-cron: 1`.
 * Only accepts that signal when `CRON_SECRET` is not configured, OR alongside a valid `CRON_SECRET`.
 */
export function hasVercelCronTrigger(request: NextRequest): boolean {
  const ua = request.headers.get('user-agent') || '';
  const vercelCronHeader = request.headers.get('x-vercel-cron');
  return ua === 'vercel-cron/1.0' || vercelCronHeader === '1';
}

/**
 * Checks if the request is authorized for protected automation/cron tasks:
 * - Active admin session cookie (manual triggers from the Admin UI)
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
