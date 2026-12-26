import { NextRequest, NextResponse } from 'next/server'
import { hasEmailDeliveryConfigured } from '@/lib/email'
import { requireAdmin } from '@/lib/admin-guard'

export async function GET(request: NextRequest) {
  const authError = requireAdmin(request)
  if (authError) return authError

  const smtpUser = process.env.SMTP_USER
  const smtpPass = process.env.SMTP_PASS
  const hasSmtp = Boolean(smtpUser && smtpUser !== 'your-email@gmail.com' && smtpPass)
  const hasResend = Boolean(process.env.RESEND_API_KEY)

  return NextResponse.json({
    configured: hasEmailDeliveryConfigured(),
    provider: hasSmtp ? (process.env.SMTP_HOST || 'SMTP') : hasResend ? 'Resend' : 'Not set',
    cronSecretConfigured: Boolean(process.env.CRON_SECRET),
  })
}
