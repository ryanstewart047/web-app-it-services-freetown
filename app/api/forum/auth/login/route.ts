import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';

import bcrypt from 'bcryptjs';
import { createSession } from '@/lib/auth-utils';
import { cookies } from 'next/headers';
import { checkRateLimit, getClientIp, createRateLimitKey } from '@/lib/server/rate-limiter';


export async function POST(req: Request) {
  try {
    const clientIp = getClientIp(req.headers);
    const rate = checkRateLimit(createRateLimitKey(clientIp, 'forum-auth-login'), {
      maxRequests: 10,
      windowMs: 15 * 60 * 1000,
    });
    if (rate.isLimited) {
      return NextResponse.json({ error: 'Too many login attempts. Please try again in 15 minutes.' }, { status: 429 });
    }

    const { email, password } = await req.json();

    if (!email || !password || typeof email !== 'string' || typeof password !== 'string') {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const technician = await prisma.technician.findUnique({ where: { email: normalizedEmail } });
    
    if (!technician || !technician.passwordHash) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const isValid = await bcrypt.compare(password, technician.passwordHash);
    if (!isValid) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    if (!technician.emailVerified) {
      return NextResponse.json({ error: 'Please verify your email address before logging in. Check your inbox.' }, { status: 403 });
    }

    if (technician.requiresPasswordChange) {
      const resetToken = await createSession(technician.id, 'password_reset_pending');
      cookies().set('forum_reset_session', resetToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 15,
        path: '/',
      });
      return NextResponse.json({ success: true, requirePasswordChange: true });
    }

    await prisma.technician.update({
      where: { id: technician.id },
      data: { isOnline: true, lastSeen: new Date() }
    });

    const token = await createSession(technician.id, 'technician');
    
    cookies().set('forum_session', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    });

    return NextResponse.json({
      success: true,
      user: {
        id: technician.id,
        name: technician.name,
        email: technician.email,
        role: technician.role,
        profilePhoto: technician.profilePhoto
      }
    });
  } catch (error) {
    console.error('Login Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
