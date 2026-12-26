import crypto from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import { hasAdminSession } from '@/lib/server/admin-session'
import { getServerSigningSecret, safeCompareStrings } from '@/lib/server/security'

const SHIRLEY_TOKEN_PREFIX = 'sh1'
const DEFAULT_ADMIN_HASH = '8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918'
export const SHIRLEY_ADMIN_PASSWORD_HASH =
  (process.env.SHIRLEY_ADMIN_PASSWORD_HASH || '').replace(/^SHIRLEY_ADMIN_PASSWORD_HASH=/, '').trim().toLowerCase() ||
  (process.env.ADMIN_PASSWORD_HASH || '').replace(/^ADMIN_PASSWORD_HASH=/, '').trim().toLowerCase() ||
  DEFAULT_ADMIN_HASH

export function hashShirleyAdminPassword(password: string) {
  return crypto.createHash('sha256').update(password).digest('hex')
}

export function createShirleyAdminSessionToken(ttlMs = 24 * 60 * 60 * 1000) {
  const nonceHex = crypto.randomBytes(16).toString('hex')
  const expMsHex = (Date.now() + ttlMs).toString(16)
  const sigHex = crypto
    .createHmac('sha256', getServerSigningSecret())
    .update(`shirley-session:v1:${nonceHex}:${expMsHex}`)
    .digest('hex')
  return `${SHIRLEY_TOKEN_PREFIX}.${nonceHex}.${expMsHex}.${sigHex}`
}

export function verifyShirleyAdminToken(token: string | undefined): boolean {
  if (!token || typeof token !== 'string') return false
  const parts = token.split('.')
  if (parts.length !== 4 || parts[0] !== SHIRLEY_TOKEN_PREFIX) return false
  const [, nonceHex, expMsHex, sigHex] = parts
  if (!/^[a-f0-9]{32}$/.test(nonceHex) || !/^[a-f0-9]{8,16}$/.test(expMsHex) || !/^[a-f0-9]{64}$/.test(sigHex)) {
    return false
  }
  const expMs = parseInt(expMsHex, 16)
  if (!Number.isFinite(expMs) || Date.now() > expMs) return false

  const expectedSig = crypto
    .createHmac('sha256', getServerSigningSecret())
    .update(`shirley-session:v1:${nonceHex}:${expMsHex}`)
    .digest('hex')
  return safeCompareStrings(sigHex, expectedSig)
}

export function isValidShirleyAdminSession(request: NextRequest) {
  const shirleySession = request.cookies.get('shirley_admin_session')?.value
  return verifyShirleyAdminToken(shirleySession) || hasAdminSession(request)
}

export function requireShirleyGalleryAdmin(request: NextRequest): NextResponse | null {
  if (isValidShirleyAdminSession(request)) {
    return null
  }

  return NextResponse.json(
    { error: 'Unauthorized: Shirley gallery admin login required.' },
    { status: 401 }
  )
}
