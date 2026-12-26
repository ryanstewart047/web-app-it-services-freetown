import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { createSession, verifySession } from '@/lib/auth-utils';
import { cookies } from 'next/headers';
import { checkRateLimit, getClientIp, createRateLimitKey } from '@/lib/server/rate-limiter';
import { safeCompareStrings } from '@/lib/server/security';

// Username hash: sha256("itsforumadmin")
const ADMIN_USERNAME_HASH = (process.env.FORUM_ADMIN_USERNAME_HASH || '').replace(/^FORUM_ADMIN_USERNAME_HASH=/, '').trim().toLowerCase() || 'd7d3825c166692fc8f42326731f4a9ba2c1a87c4031b94c0f0096d7dfd07299b';
// Password hash fallback (override with FORUM_ADMIN_PASSWORD_HASH or ADMIN_PASSWORD_HASH in production)
const ADMIN_PASSWORD_HASH =
  (process.env.FORUM_ADMIN_PASSWORD_HASH || '').replace(/^FORUM_ADMIN_PASSWORD_HASH=/, '').trim().toLowerCase() ||
  (process.env.ADMIN_PASSWORD_HASH || '').replace(/^ADMIN_PASSWORD_HASH=/, '').trim().toLowerCase() ||
  '8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918';

function hashValue(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export async function POST(req: Request) {
  try {
    const clientIp = getClientIp(req.headers);
    const rate = checkRateLimit(createRateLimitKey(clientIp, 'forum-admin-auth'), {
      maxRequests: 5,
      windowMs: 15 * 60 * 1000,
    });
    if (rate.isLimited) {
      return NextResponse.json(
        { error: 'Too many login attempts. Please try again in 15 minutes.' },
        { status: 429 }
      );
    }

    const body = await req.json();
    const { username, password } = body;

    if (!username || !password || typeof username !== 'string' || typeof password !== 'string') {
      return NextResponse.json({ error: 'Invalid credentials.' }, { status: 400 });
    }

    const hashedUsername = hashValue(username.trim());
    const hashedPassword = hashValue(password);

    const usernameMatch = safeCompareStrings(hashedUsername, ADMIN_USERNAME_HASH);
    const passwordMatch = safeCompareStrings(hashedPassword, ADMIN_PASSWORD_HASH);

    if (!usernameMatch || !passwordMatch) {
      await new Promise(r => setTimeout(r, 1200));
      return NextResponse.json({ error: 'Invalid admin credentials.' }, { status: 401 });
    }

    const token = await createSession('master-admin', 'superadmin');

    cookies().set('forum_admin_session', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 60 * 60 * 4,
      path: '/'
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Forum Admin Auth Error:', error);
    return NextResponse.json({ error: 'Server error.' }, { status: 500 });
  }
}

export async function GET() {
  const token = cookies().get('forum_admin_session')?.value;
  if (!token) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
  const payload = await verifySession(token);
  if (!payload || payload.role !== 'superadmin') {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
  return NextResponse.json({ authenticated: true });
}

export async function DELETE() {
  cookies().delete('forum_admin_session');
  return NextResponse.json({ success: true });
}
