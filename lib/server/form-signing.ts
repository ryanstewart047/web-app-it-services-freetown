/**
 * Request signing utility for form submissions
 */

import crypto from 'crypto';
import { getServerSigningSecret, safeCompareStrings } from '@/lib/server/security';

function getSigningKey(): string {
  return process.env.FORM_SIGNING_KEY || getServerSigningSecret();
}

export function signData(data: string): string {
  return crypto
    .createHmac('sha256', getSigningKey())
    .update(data)
    .digest('hex');
}

export function verifySignature(data: string, signature: string): boolean {
  if (!signature || typeof signature !== 'string') return false;
  const expectedSignature = signData(data);
  return safeCompareStrings(expectedSignature, signature);
}

export function createSignedPayload(data: Record<string, any>) {
  const dataString = JSON.stringify(data);
  const signature = signData(dataString);

  return {
    data,
    signature,
    timestamp: Date.now()
  };
}

export function verifySignedPayload(payload: any): boolean {
  if (!payload || !payload.data || !payload.signature || typeof payload.timestamp !== 'number') {
    return false;
  }

  const fiveMinutes = 5 * 60 * 1000;
  const age = Date.now() - payload.timestamp;
  if (!Number.isFinite(age) || age > fiveMinutes || age < -60_000) {
    console.warn('[Form Signing] Invalid or expired payload timestamp');
    return false;
  }

  const dataString = JSON.stringify(payload.data);
  return verifySignature(dataString, payload.signature);
}
