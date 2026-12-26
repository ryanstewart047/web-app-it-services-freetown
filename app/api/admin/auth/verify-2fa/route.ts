import { NextRequest, NextResponse } from 'next/server';
import { verify2FACodeAsync } from '@/lib/server/admin-2fa';
import { createSignedAdminSessionToken } from '@/lib/server/admin-session';
import { checkRateLimit, getClientIp, createRateLimitKey } from '@/lib/server/rate-limiter';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const clientIp = getClientIp(request.headers);
    const ipLimit = checkRateLimit(createRateLimitKey(clientIp, 'admin-verify-2fa'), {
      maxRequests: 8,
      windowMs: 15 * 60 * 1000,
    });

    if (ipLimit.isLimited) {
      return NextResponse.json(
        { error: 'Too many verification attempts. Please try again in 15 minutes.' },
        { status: 429 }
      );
    }

    const body = await request.json();
    const { pendingToken, method, code } = body;

    if (!pendingToken || typeof pendingToken !== 'string') {
      return NextResponse.json(
        { error: 'Invalid or missing pending verification token.' },
        { status: 400 }
      );
    }

    if (!method || (method !== 'email' && method !== 'totp')) {
      return NextResponse.json(
        { error: 'Invalid verification method. Must be "email" or "totp".' },
        { status: 400 }
      );
    }

    if (!code || typeof code !== 'string') {
      return NextResponse.json(
        { error: 'Verification code is required.' },
        { status: 400 }
      );
    }

    const tokenLimit = checkRateLimit(`2fa-token:${pendingToken.slice(0, 32)}`, {
      maxRequests: 5,
      windowMs: 15 * 60 * 1000,
    });
    if (tokenLimit.isLimited) {
      return NextResponse.json(
        { error: 'Too many failed code attempts for this session. Please log in again.' },
        { status: 429 }
      );
    }

    // Verify code against 2FA engine
    const verification = await verify2FACodeAsync(pendingToken, method, code);

    if (!verification.valid) {
      return NextResponse.json(
        { error: verification.error || 'Verification failed.' },
        { status: 401 }
      );
    }

    // 2FA code verified! Issue full HMAC-signed admin session token & cookie
    const sessionToken = createSignedAdminSessionToken(24 * 60 * 60 * 1000);
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const response = NextResponse.json({
      success: true,
      message: '2FA Verification successful! Logged in.',
      expiresAt: expiresAt.toISOString()
    });

    response.cookies.set('admin_session', sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 24 * 60 * 60,
      path: '/'
    });

    console.log(`[Admin 2FA] Successful 2FA login via ${method.toUpperCase()}`);

    return response;
  } catch (error) {
    console.error('[Admin 2FA Verification Error]:', error);
    return NextResponse.json(
      { error: '2FA verification failed due to server error.' },
      { status: 500 }
    );
  }
}
