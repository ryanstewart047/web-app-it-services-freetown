import { randomInt, randomUUID } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { sendSimGuardMail } from '@/lib/server/simguard-mail'
import { hashClientAddress, hashOtp, normalizeEmail } from '@/lib/server/simguard-auth'

export const runtime = 'nodejs'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const email = normalizeEmail(body?.email)
    if (!email) return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 })

    const now = new Date()
    const since = new Date(now.getTime() - 60 * 60 * 1000)
    const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
    const ipHash = hashClientAddress(forwarded)

    await prisma.simGuardEmailChallenge.deleteMany({
      where: { expiresAt: { lt: new Date(now.getTime() - 24 * 60 * 60 * 1000) } },
    })

    const [emailRequests, ipRequests] = await Promise.all([
      prisma.simGuardEmailChallenge.count({ where: { email, createdAt: { gte: since } } }),
      prisma.simGuardEmailChallenge.count({ where: { ipHash, createdAt: { gte: since } } }),
    ])
    if (emailRequests >= 3 || ipRequests >= 10) {
      return NextResponse.json({ error: 'Too many verification attempts. Try again later.' }, { status: 429 })
    }

    const challengeId = randomUUID()
    const code = randomInt(0, 1000000).toString().padStart(6, '0')
    const expiresAt = new Date(now.getTime() + 10 * 60 * 1000)
    await prisma.simGuardEmailChallenge.create({
      data: { id: challengeId, email, codeHash: hashOtp(challengeId, code), ipHash, expiresAt },
    })

    try {
      await sendSimGuardMail({
        to: email,
        subject: 'SimGuard email verification code',
        text: 'Your SimGuard verification code is ' + code + '. It expires in 10 minutes. If you did not request it, ignore this message.',
        html: '<p>Your SimGuard verification code is:</p><p style="font-size:28px;font-weight:bold;letter-spacing:6px">' +
          code + '</p><p>It expires in 10 minutes. If you did not request it, ignore this message.</p>',
      })
    } catch {
      await prisma.simGuardEmailChallenge.delete({ where: { id: challengeId } }).catch(() => undefined)
      console.error('[SimGuard] Verification email delivery failed')
      return NextResponse.json({ error: 'Could not send the verification email. Please try again later.' }, { status: 503 })
    }

    return NextResponse.json({ challengeId, expiresInSeconds: 600 })
  } catch (error) {
    console.error('[SimGuard] Enrollment start failed:', error instanceof Error ? error.message : 'unknown')
    return NextResponse.json({ error: 'Unable to start email verification.' }, { status: 500 })
  }
}
