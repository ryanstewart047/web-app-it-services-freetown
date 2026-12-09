import { createHmac, timingSafeEqual } from 'node:crypto'
import { jwtVerify, SignJWT } from 'jose'

const issuer = 'https://www.itservicesfreetown.com'
const audience = 'simguard-android'

function secretBytes(): Uint8Array {
  const secret = process.env.SIMGUARD_TOKEN_SECRET
  if (!secret || secret.length < 32) {
    throw new Error('SIMGUARD_TOKEN_SECRET must contain at least 32 characters')
  }
  return new TextEncoder().encode(secret)
}

export function hashOtp(challengeId: string, code: string): string {
  return createHmac('sha256', secretBytes())
    .update('otp:' + challengeId + ':' + code)
    .digest('hex')
}

export function safeEqualHex(left: string, right: string): boolean {
  if (!/^[a-f0-9]{64}$/i.test(left) || !/^[a-f0-9]{64}$/i.test(right)) return false
  return timingSafeEqual(Buffer.from(left, 'hex'), Buffer.from(right, 'hex'))
}

export function hashClientAddress(address: string): string {
  return createHmac('sha256', secretBytes())
    .update('ip:' + (address || 'unknown'))
    .digest('hex')
}

export async function issueDeviceToken(email: string, tokenId: string): Promise<string> {
  return new SignJWT({ email, scope: 'simguard:report' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuer(issuer)
    .setAudience(audience)
    .setSubject('simguard-device')
    .setJti(tokenId)
    .setIssuedAt()
    .setExpirationTime('365d')
    .sign(secretBytes())
}

export async function verifyDeviceToken(token: string) {
  const { payload } = await jwtVerify(token, secretBytes(), { issuer, audience })
  if (payload.sub !== 'simguard-device' || payload.scope !== 'simguard:report' ||
      typeof payload.email !== 'string' || typeof payload.jti !== 'string') {
    throw new Error('Invalid SimGuard token')
  }
  return { email: payload.email, tokenId: payload.jti }
}

export function normalizeEmail(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const email = value.trim().toLowerCase()
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null
  return email
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char] || char)
}
