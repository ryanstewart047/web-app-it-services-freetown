import { NextResponse, NextRequest } from 'next/server';
import { createSession } from '@/lib/auth-utils';
import { hasAdminSession } from '@/lib/server/admin-session';
import { getTrustedAppUrl } from '@/lib/server/security';

export const dynamic = 'force-dynamic';

/**
 * Bridge endpoint: only issues a forum_admin_session when the caller
 * already holds a cryptographically verified main admin_session cookie.
 */
export async function GET(request: NextRequest) {
  const fallbackLoginUrl = getTrustedAppUrl('/forum/admin/login');

  try {
    if (!hasAdminSession(request)) {
      return NextResponse.redirect(fallbackLoginUrl);
    }

    const forumAdminToken = await createSession('master-admin', 'superadmin');
    const response = NextResponse.redirect(getTrustedAppUrl('/forum/admin'));

    response.cookies.set('forum_admin_session', forumAdminToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 60 * 60 * 4,
      path: '/',
    });

    return response;
  } catch (error) {
    console.error('Forum admin bridge error:', error);
    return NextResponse.redirect(fallbackLoginUrl);
  }
}
