import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { escapeHtml, verifyDeviceToken } from '@/lib/server/simguard-auth'
import { sendSimGuardMail } from '@/lib/server/simguard-mail'

export const runtime = 'nodejs'

function field(value: unknown, max = 4000): string {
  return typeof value === 'string'
    ? value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max)
    : ''
}

export async function POST(request: NextRequest) {
  try {
    const contentLength = Number(request.headers.get('content-length') || 0)
    if (contentLength > 24_000) return NextResponse.json({ error: 'Report is too large.' }, { status: 413 })

    const authorization = request.headers.get('authorization') || ''
    const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : ''
    if (!token) return NextResponse.json({ error: 'Enrollment required.' }, { status: 401 })

    let identity
    try {
      identity = await verifyDeviceToken(token)
    } catch {
      return NextResponse.json({ error: 'Enrollment expired. Verify your email again.' }, { status: 401 })
    }

    const device = await prisma.simGuardDevice.findUnique({ where: { tokenId: identity.tokenId } })
    if (!device || device.email !== identity.email) {
      return NextResponse.json({ error: 'Enrollment was revoked. Verify your email again.' }, { status: 401 })
    }

    const body = await request.json()
    const isTest = body?.test === true
    const previous = field(body?.previous, 4000)
    const current = field(body?.current, 4000)
    const location = field(body?.location, 1000)
    const deviceInfo = field(body?.device, 2000)
    const detectedAt = field(body?.detectedAt, 80)
    if (!current || !detectedAt) return NextResponse.json({ error: 'Report details are incomplete.' }, { status: 400 })

    const now = new Date()
    const cutoff = new Date(now.getTime() - (isTest ? 60_000 : 30_000))
    const where = isTest
      ? { tokenId: identity.tokenId, OR: [{ lastTestAt: null }, { lastTestAt: { lte: cutoff } }] }
      : { tokenId: identity.tokenId, OR: [{ lastAlertAt: null }, { lastAlertAt: { lte: cutoff } }] }
    const data = isTest ? { lastTestAt: now } : { lastAlertAt: now }
    const allowed = await prisma.simGuardDevice.updateMany({ where, data })
    if (allowed.count !== 1) {
      return NextResponse.json({ error: 'A report was sent recently. Please wait before sending another.' }, { status: 429 })
    }

    const title = isTest ? 'SimGuard test email' : 'SimGuard SIM change alert'
    const lines = [
      isTest ? 'This is a test message from SimGuard.' : 'A SIM subscription change was detected.',
      '',
      'Detected at: ' + detectedAt,
      'Email sent: ' + now.toISOString(),
      '',
      '=== CURRENT SIM ===',
      current,
      '',
      '=== PREVIOUS SIM ===',
      previous || '(not available)',
      '',
      '=== LOCATION ===',
      location || '(not available)',
      '',
      '=== DEVICE ===',
      deviceInfo || '(not available)',
    ]
    const text = lines.join('\n')
    const html = '<h2>' + escapeHtml(title) + '</h2><pre style="white-space:pre-wrap;font-family:Arial,sans-serif">' +
      escapeHtml(text) + '</pre>'
    try {
      await sendSimGuardMail({ to: identity.email, subject: '[SimGuard] ' + title, text, html })
    } catch (error) {
      console.error('[SimGuard] Report email failed:', error instanceof Error ? error.message : 'unknown')
      return NextResponse.json({ error: 'Email delivery failed. SimGuard will retry.' }, { status: 503 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('[SimGuard] Report failed:', error instanceof Error ? error.message : 'unknown')
    return NextResponse.json({ error: 'Unable to send report.' }, { status: 500 })
  }
}
