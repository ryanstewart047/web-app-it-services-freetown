import { NextRequest, NextResponse } from 'next/server';
import { lookupForensicsLicense } from '@/lib/server/forensics-license';
import { checkRateLimit, createRateLimitKey, getClientIp } from '@/lib/server/rate-limiter';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  return handleVerification(request);
}

export async function POST(request: NextRequest) {
  return handleVerification(request);
}

async function handleVerification(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(createRateLimitKey(ip, 'forensics-verify-license'), {
    maxRequests: 30,
    windowMs: 15 * 60 * 1000,
  });
  if (limit.isLimited) {
    return NextResponse.json(
      { valid: false, error: 'Too many verification attempts. Please wait a few minutes.' },
      { status: 429 }
    );
  }

  const { searchParams } = new URL(request.url);
  let key = searchParams.get('key');

  if (!key && request.method === 'POST') {
    try {
      const body = await request.json();
      key = body.key;
    } catch {}
  }

  if (!key || typeof key !== 'string') {
    return NextResponse.json({ valid: false, error: 'License key is required' }, { status: 400 });
  }

  const result = await lookupForensicsLicense(key);

  if (!result.valid || !result.record) {
    return NextResponse.json(
      {
        valid: false,
        error: result.reason || 'Invalid or expired license key. Please check your purchase receipt.',
      },
      { status: 404 }
    );
  }

  return NextResponse.json({
    valid: true,
    tier: result.record.tier,
    status: result.record.status,
    plan: result.record.planTitle,
    issuedAt: result.record.createdAt,
    expiresAt: result.record.expiresAt,
    features: [
      'unlimited_scans',
      'ai_deepfake_detector',
      'high_res_ela',
      'gps_streetview',
      'pdf_dossier_export',
    ],
  });
}
