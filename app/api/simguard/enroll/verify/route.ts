import { randomUUID } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { hashOtp, issueDeviceToken, normalizeEmail, safeEqualHex } from '@/lib/server/simguard-auth'

export const runtime = 'nodejs'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const challengeId = typeof body?.challengeId === 'string' ? body.challengeId : ''
    const code = typeof body?.code === 'string' ? body.code.trim() : ''
    const email = normalizeEmail(body?.email)
    if (!/^[0-9a-f-]{36}$/i.test(challengeId) || !/^\d{6}$/.test(code) || !email) {
      return NextResponse.json({ error: 'Invalid verification details.' }, { status: 400 })
    }

    const now = new Date()
    const challenge = await prisma.simGuardEmailChallenge.findUnique({ where: { id: challengeId } })
    if (!challenge || challenge.email !== email || challenge.consumedAt ||
        challenge.expiresAt <= now || challenge.attempts >= 5) {
      return NextResponse.json({ error: 'Code expired or invalid. Request a new code.' }, { status: 400 })
    }

    if (!safeEqualHex(challenge.codeHash, hashOtp(challenge.id, code))) {
      await prisma.simGuardEmailChallenge.updateMany({
        where: { id: challenge.id, consumedAt: null, attempts: { lt: 5 } },
        data: { attempts: { increment: 1 } },
      })
      return NextResponse.json({ error: 'Incorrect verification code.' }, { status: 400 })
    }

    const consumed = await prisma.simGuardEmailChallenge.updateMany({
      where: { id: challenge.id, consumedAt: null, expiresAt: { gt: now }, attempts: { lt: 5 } },
      data: { consumedAt: now },
    })
    if (consumed.count !== 1) {
      return NextResponse.json({ error: 'Code expired or already used. Request a new code.' }, { status: 409 })
    }

    const tokenId = randomUUID()
    await prisma.simGuardDevice.create({ data: { tokenId, email } })
    const token = await issueDeviceToken(email, tokenId)
    await prisma.simGuardEmailChallenge.deleteMany({
      where: { email, id: { not: challenge.id }, createdAt: { lt: new Date(now.getTime() - 24 * 60 * 60 * 1000) } },
    })

    return NextResponse.json({ token, email, expiresInDays: 365 })
  } catch (error) {
    console.error('[SimGuard] Enrollment verification failed:', error instanceof Error ? error.message : 'unknown')
    return NextResponse.json({ error: 'Unable to verify this email.' }, { status: 500 })
  }
}
