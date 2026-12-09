import nodemailer from 'nodemailer'

export async function sendSimGuardMail(input: {
  to: string
  subject: string
  text: string
  html: string
}) {
  const user = process.env.SMTP_USER
  const pass = process.env.SMTP_PASS
  if (!user || !pass) throw new Error('Website SMTP is not configured')

  const port = Number(process.env.SMTP_PORT || 587)
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port,
    secure: port === 465,
    auth: { user, pass },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  })
  const from = process.env.EMAIL_FROM || process.env.FROM_EMAIL || user
  return transporter.sendMail({ from, to: input.to, subject: input.subject, text: input.text, html: input.html })
}
