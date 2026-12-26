/**
 * Admin Authentication Guard
 * ---------------------------------------------------------------------------
 * Canonical `requireAdmin(request)` helper that validates the HMAC-signed
 * `admin_session` cookie issued by `/api/admin/auth` or `/api/admin/auth/verify-2fa`.
 */

import { NextRequest, NextResponse } from 'next/server';
import { hasAdminSession } from '@/lib/server/admin-session';

/**
 * Validates the signed admin_session cookie on the incoming request.
 * @returns NextResponse (401) if unauthenticated/forged/expired, or null if authenticated.
 */
export function requireAdmin(request: NextRequest): NextResponse | null {
  if (hasAdminSession(request)) {
    return null;
  }

  const hasCookie = Boolean(request.cookies.get('admin_session')?.value);
  if (hasCookie) {
    console.warn('[requireAdmin] Rejected invalid/expired admin session token from IP:', getAdminIp(request));
  }

  return NextResponse.json(
    { error: 'Unauthorized: valid admin session required.' },
    { status: 401 }
  );
}

/**
 * Sanitises a plain-text string by stripping HTML tags and dangerous
 * JavaScript-injection patterns before persisting to the database.
 */
export function sanitizeText(input: unknown): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/on\w+\s*=/gi, '')
    .replace(/data\s*:/gi, '')
    .replace(/<[^>]+>/g, '')
    .trim()
    .slice(0, 5000);
}

/**
 * Returns the best-guess client IP from an incoming request.
 */
export function getAdminIp(request: NextRequest): string {
  return (
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown'
  );
}
