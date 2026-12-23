import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { createPooledEmailSender, hasEmailDeliveryConfigured } from '@/lib/email'
import { canRunProtectedAutomation } from '@/lib/server/admin-session'
import { generateNewsletterIssue } from '@/lib/server/email-ai-generator'

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 60; // Extend Vercel timeout to 60s for AI and email processing

const WEEKLY_COOLDOWN_MS = 1000 * 60 * 60 * 24 * 6; // Prevent duplicate automated runs within 6 days

const DEFAULT_TOPICS = [
  "5 Essential Tips to Keep Your Laptop from Overheating in Freetown's Heat",
  "How to Protect Your Smartphone Screen from Scratches and Accidental Drops",
  "Warning Signs Your Computer Hard Drive is About to Fail (And How to Save Your Data)",
  "Easy Ways to Boost Your Home Wi-Fi Signal Strength and Speed",
  "Why You Should Stop Leaving Your Phone Plugs and Laptop Chargers in the Outlet",
  "How to Clean Your Phone Charging Port Safely (Fix Charging Issues)",
  "How to Secure Your Social Media Accounts from Hackers (2-Factor Authentication)",
  "What to Do Immediately if You Spill Water or Tea on Your Laptop"
]

export async function GET(request: NextRequest) {
  return handleNewsletterCron(request)
}

export async function POST(request: NextRequest) {
  return handleNewsletterCron(request)
}

async function handleNewsletterCron(request: NextRequest) {
  const isManual = request.nextUrl.searchParams.get('manual') === 'true'
  const isForce = request.nextUrl.searchParams.get('force') === 'true'
  const startedAt = Date.now()

  if (!canRunProtectedAutomation(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    // 1. Fetch or initialize settings
    let settings = await prisma.weeklyNewsletterSettings.findUnique({
      where: { id: 'active' }
    })

    if (!settings) {
      settings = await prisma.weeklyNewsletterSettings.create({
        data: {
          id: 'active',
          enabled: false,
          topics: DEFAULT_TOPICS
        }
      })
    }

    if (!settings.enabled && !isManual) {
      return NextResponse.json({
        success: false,
        skipped: true,
        message: 'Weekly automated newsletter is disabled. Enable it in Settings to run automatically, or use Manual Blast to send now.'
      })
    }

    // Prevent accidental duplicate blasts when both cron and catch-up triggers fire in the same week
    if (!isManual && !isForce && settings.lastSentAt) {
      const elapsedMs = Date.now() - new Date(settings.lastSentAt).getTime()
      if (elapsedMs < WEEKLY_COOLDOWN_MS) {
        return NextResponse.json({
          success: true,
          skipped: true,
          lastSentAt: settings.lastSentAt,
          message: 'Weekly newsletter already sent recently within the last 6 days.'
        })
      }
    }

    // 2. Check SMTP or Resend delivery configuration
    if (!hasEmailDeliveryConfigured()) {
      const errMsg = 'Email service is not configured. Add SMTP_USER/SMTP_PASS or RESEND_API_KEY in Vercel environment variables.'
      await prisma.weeklyNewsletterLog.create({
        data: {
          status: 'failed',
          topic: 'Configuration Error',
          subject: 'Email Delivery Not Configured',
          recipients: 0,
          error: errMsg,
        }
      }).catch(() => {})

      return NextResponse.json({
        success: false,
        error: errMsg
      }, { status: 503 })
    }

    // 3. Topic selection via LRU rotation
    const topics = Array.isArray(settings.topics)
      ? (settings.topics as string[]).filter((t) => typeof t === 'string' && t.trim().length > 0)
      : DEFAULT_TOPICS

    if (topics.length === 0) {
      return NextResponse.json({ success: false, error: 'No newsletter topics configured.' }, { status: 400 })
    }

    const recentLogs = await prisma.weeklyNewsletterLog.findMany({
      where: { status: 'success' },
      orderBy: { createdAt: 'desc' },
      take: Math.max(1, topics.length - 1)
    })

    const recentlySentTopics = recentLogs.map(log => log.topic)
    let availableTopics = topics.filter(topic => !recentlySentTopics.includes(topic))
    if (availableTopics.length === 0) {
      availableTopics = topics
    }
    const selectedTopic = availableTopics[0]

    console.log(`[Weekly Newsletter] Selected Topic: "${selectedTopic}" (manual=${isManual})`)

    // 4. Generate newsletter content
    const { subject, content } = await generateNewsletterIssue(selectedTopic)
    const appBaseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://www.itservicesfreetown.com'

    // 5. Fetch active newsletter subscribers
    const subscribers = await prisma.emailLead.findMany({
      where: {
        source: 'newsletter',
        deliveryFailed: false
      }
    })

    if (subscribers.length === 0) {
      console.log('[Weekly Newsletter] No active subscribers found.')
      await prisma.weeklyNewsletterLog.create({
        data: {
          status: 'success',
          topic: selectedTopic,
          subject,
          imageUrl: null,
          recipients: 0,
        }
      })

      await prisma.weeklyNewsletterSettings.update({
        where: { id: 'active' },
        data: { lastSentAt: new Date() }
      })

      return NextResponse.json({
        success: true,
        topic: selectedTopic,
        recipients: 0,
        message: 'No active subscribers found.'
      })
    }

    console.log(`[Weekly Newsletter] Sending via pooled sender to ${subscribers.length} subscriber(s)...`)

    // 6. Send via pooled SMTP connection (or Resend) cleanly within Vercel 60s budget
    const mailer = createPooledEmailSender()
    const prefix = settings.subjectPrefix || ''
    const fullSubject = prefix && !subject.startsWith(prefix) ? `${prefix}${subject}` : subject

    let successCount = 0
    let failedCount = 0
    let firstError = ''
    let stoppedForTimeoutBudget = false

    try {
      for (let i = 0; i < subscribers.length; i++) {
        // Leave ~6s at the end to flush logs cleanly before Vercel 60s limit
        if (Date.now() - startedAt > 50000) {
          stoppedForTimeoutBudget = true
          break
        }

        const sub = subscribers[i]
        try {
          const result = await mailer.send({
            to: sub.email,
            subject: fullSubject,
            html: `
              <!DOCTYPE html>
              <html>
              <head>
                <style>
                  body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f4f5; }
                  .container { max-width: 600px; margin: 20px auto; padding: 30px; background-color: #ffffff; border-radius: 24px; box-shadow: 0 4px 20px rgba(0,0,0,0.05); }
                  .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #e4e4e7; font-size: 11px; color: #71717a; text-align: center; line-height: 1.5; }
                  .footer a { color: #2563eb; text-decoration: none; font-weight: bold; }
                  .footer a:hover { text-decoration: underline; }
                  h1 { color: #0f172a; font-size: 24px; font-weight: 800; margin-bottom: 20px; }
                  p { margin-bottom: 16px; font-size: 15px; color: #334155; }
                  ul, ol { margin-bottom: 20px; padding-left: 20px; color: #334155; }
                  li { margin-bottom: 8px; font-size: 15px; }
                </style>
              </head>
              <body>
                <div class="container">
                  <div class="main-content">
                    ${content}
                  </div>
                  <div class="footer">
                    <div style="margin-bottom: 20px; padding-bottom: 20px; border-bottom: 1px solid #e4e4e7;">
                      <p style="font-size: 14px; margin-bottom: 10px; font-weight: bold; color: #0f172a;">Quick Links:</p>
                      <p style="font-size: 13px;">
                        <a href="${appBaseUrl}" style="margin: 0 10px;">Homepage</a> |
                        <a href="${appBaseUrl}/marketplace" style="margin: 0 10px;">Shop Products</a> |
                        <a href="${appBaseUrl}/book-appointment" style="margin: 0 10px;">Book a Repair</a> |
                        <a href="${appBaseUrl}/chat" style="margin: 0 10px;">Live Chat</a> |
                        <a href="https://wa.me/23233399391" style="margin: 0 10px;">WhatsApp Support</a>
                      </p>
                    </div>
                    <p><strong><a href="${appBaseUrl}" style="color: #333;">BridgeTech IT Services</a></strong><br>#1 Regent Highway, Jui Junction | Freetown, Sierra Leone</p>
                    <p style="font-size: 10px; color: #9ca3af; margin-top: 15px;">You received this email because you subscribed to our weekly newsletter.</p>
                    <p style="font-size: 10px; color: #9ca3af;">
                      <a href="${appBaseUrl}/unsubscribe?email=${encodeURIComponent(sub.email)}" style="color: #9ca3af; font-weight: normal; text-decoration: underline;">Unsubscribe</a> |
                      <a href="${appBaseUrl}/privacy" style="color: #9ca3af; font-weight: normal; text-decoration: underline;">Privacy Policy</a>
                    </p>
                  </div>
                </div>
              </body>
              </html>
            `
          })

          if (result.success) {
            successCount++
          } else {
            failedCount++
            if (!firstError && result.error) firstError = result.error
            if (result.isHardBounce) {
              console.warn(`[Weekly Newsletter] Hard bounce for ${sub.email}. Marking deliveryFailed.`)
              await prisma.emailLead.update({
                where: { id: sub.id },
                data: { deliveryFailed: true }
              }).catch(() => {})
            }
          }
        } catch (err: any) {
          failedCount++
          if (!firstError) firstError = err?.message || 'Unexpected send error'
        }
      }
    } finally {
      mailer.close()
    }

    const logStatus = successCount > 0 ? 'success' : 'failed'
    const logError =
      successCount === 0
        ? (firstError || 'All newsletter sends failed')
        : stoppedForTimeoutBudget
          ? `Stopped near timeout limit (${successCount}/${subscribers.length} sent)`
          : failedCount > 0
            ? `${failedCount} recipient(s) failed (${firstError})`
            : null

    await prisma.weeklyNewsletterLog.create({
      data: {
        status: logStatus,
        topic: selectedTopic,
        subject,
        imageUrl: null,
        recipients: successCount,
        error: logError,
      }
    })

    if (successCount > 0) {
      await prisma.weeklyNewsletterSettings.update({
        where: { id: 'active' },
        data: { lastSentAt: new Date() }
      })
    }

    return NextResponse.json(
      {
        success: successCount > 0,
        topic: selectedTopic,
        subject: fullSubject,
        recipients: successCount,
        failedCount,
        totalSubscribers: subscribers.length,
        error: logStatus === 'failed' ? logError : undefined,
      },
      { status: logStatus === 'failed' ? 500 : 200 }
    )
  } catch (error: any) {
    console.error('[Weekly Newsletter Cron Error]:', error)

    try {
      await prisma.weeklyNewsletterLog.create({
        data: {
          status: 'failed',
          topic: 'Automation Error',
          subject: 'Newsletter Generation Failed',
          recipients: 0,
          error: error?.message || 'Unknown automation error'
        }
      })
    } catch {}

    return NextResponse.json({
      success: false,
      error: error?.message || 'Unknown automation error'
    }, { status: 500 })
  }
}
