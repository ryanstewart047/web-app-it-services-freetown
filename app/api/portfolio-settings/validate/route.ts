import { NextRequest, NextResponse } from 'next/server';
import { hasAdminSession } from '@/lib/server/admin-session';
import { safeCompareStrings } from '@/lib/server/security';

export async function POST(request: NextRequest) {
  try {
    if (hasAdminSession(request)) {
      return NextResponse.json({ valid: true, message: 'Authentication successful' });
    }

    const body = await request.json();
    const { password } = body;

    if (!password || typeof password !== 'string') {
      return NextResponse.json({ valid: false, message: 'Password required' }, { status: 400 });
    }

    const adminPassword = process.env.ADMIN_PASSWORD;
    if (adminPassword && safeCompareStrings(password, adminPassword)) {
      return NextResponse.json({ valid: true, message: 'Authentication successful' });
    }

    return NextResponse.json({ valid: false, message: 'Invalid password' }, { status: 401 });
  } catch (error) {
    console.error('Error validating password:', error);
    return NextResponse.json({ valid: false, message: 'Validation error' }, { status: 500 });
  }
}
