import { NextRequest, NextResponse } from 'next/server';
import { generateSecureLicenseKey, issueForensicsLicense } from '@/lib/server/forensics-license';
import { checkRateLimit, createRateLimitKey, getClientIp } from '@/lib/server/rate-limiter';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  return generateDemoKey(request);
}

export async function GET(request: NextRequest) {
  return generateDemoKey(request);
}

async function generateDemoKey(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(createRateLimitKey(ip, 'forensics-demo-key'), {
    maxRequests: 3,
    windowMs: 24 * 60 * 60 * 1000,
  });
  if (limit.isLimited) {
    return NextResponse.json(
      { success: false, error: 'Demo key limit reached for today. Please purchase a license or retry tomorrow.' },
      { status: 429 }
    );
  }

  const expiresAtDate = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const demoKey = generateSecureLicenseKey('BTFL-PRO-DEMO');

  await issueForensicsLicense({
    licenseKey: demoKey,
    planId: 'demo',
    planTitle: 'ForensicLens Pro (24-Hour Full Access Demo)',
    tier: 'pro',
    expiresAt: expiresAtDate,
  });

  return NextResponse.json({
    success: true,
    licenseKey: demoKey,
    plan: 'ForensicLens Pro (24-Hour Full Access Demo)',
    status: 'active',
    tier: 'pro',
    expiresAt: expiresAtDate.toISOString(),
    features: [
      'unlimited_scans',
      'ai_deepfake_detector',
      'high_res_ela',
      'gps_streetview',
      'pdf_dossier_export',
      'color_channels',
      'cryptographic_sha256'
    ],
    message: 'Demo license key successfully generated. Valid for 24 hours with all Pro features unlocked.'
  });
}
