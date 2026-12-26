import crypto from 'crypto';
import { prisma } from '@/lib/prisma';

export interface ForensicsLicenseRecord {
  licenseKey: string;
  planId: string;
  planTitle: string;
  tier: string;
  status: 'active' | 'revoked';
  customerEmail: string;
  orderNumber: string | null;
  expiresAt: string | null;
  createdAt: string;
}

const HAS_DATABASE = Boolean(process.env.DATABASE_URL);
let tableReady: Promise<boolean> | null = null;
const memoryFallbackLicenses = new Map<string, ForensicsLicenseRecord>();

async function ensureLicenseTable(): Promise<boolean> {
  if (!HAS_DATABASE) return false;
  if (!tableReady) {
    tableReady = (async () => {
      try {
        await prisma.$executeRawUnsafe(`
          CREATE TABLE IF NOT EXISTS "ForensicsLicense" (
            "licenseKey" TEXT PRIMARY KEY,
            "planId" TEXT NOT NULL,
            "planTitle" TEXT NOT NULL,
            "tier" TEXT NOT NULL DEFAULT 'pro',
            "status" TEXT NOT NULL DEFAULT 'active',
            "customerEmail" TEXT NOT NULL DEFAULT '',
            "orderNumber" TEXT,
            "expiresAt" TIMESTAMPTZ,
            "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
          )
        `);
        return true;
      } catch (err) {
        console.error('[ForensicsLicense] Table init error:', err);
        return false;
      }
    })();
  }
  return tableReady;
}

export function generateSecureLicenseKey(prefix: 'BTFL-PRO' | 'BTFL-PRO-DEMO' = 'BTFL-PRO'): string {
  const seg = () => crypto.randomBytes(2).toString('hex').toUpperCase();
  if (prefix === 'BTFL-PRO-DEMO') {
    return `BTFL-PRO-DEMO-${seg()}-${seg()}`;
  }
  return `BTFL-PRO-${seg()}-${seg()}-${seg()}`;
}

export async function issueForensicsLicense(input: {
  licenseKey?: string;
  planId: string;
  planTitle: string;
  tier?: string;
  customerEmail?: string;
  orderNumber?: string | null;
  expiresAt?: Date | null;
}): Promise<ForensicsLicenseRecord> {
  const licenseKey = (input.licenseKey || generateSecureLicenseKey('BTFL-PRO')).trim().toUpperCase();
  const record: ForensicsLicenseRecord = {
    licenseKey,
    planId: input.planId,
    planTitle: input.planTitle,
    tier: input.tier || 'pro',
    status: 'active',
    customerEmail: (input.customerEmail || '').trim().toLowerCase(),
    orderNumber: input.orderNumber || null,
    expiresAt: input.expiresAt ? input.expiresAt.toISOString() : null,
    createdAt: new Date().toISOString(),
  };

  memoryFallbackLicenses.set(licenseKey, record);

  if (await ensureLicenseTable()) {
    await prisma.$executeRawUnsafe(
      `INSERT INTO "ForensicsLicense" ("licenseKey", "planId", "planTitle", "tier", "status", "customerEmail", "orderNumber", "expiresAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::timestamptz)
       ON CONFLICT ("licenseKey") DO NOTHING`,
      record.licenseKey,
      record.planId,
      record.planTitle,
      record.tier,
      record.status,
      record.customerEmail,
      record.orderNumber,
      record.expiresAt
    );
  }

  return record;
}

export async function lookupForensicsLicense(rawKey: string): Promise<{
  found: boolean;
  valid: boolean;
  reason?: string;
  record?: ForensicsLicenseRecord;
}> {
  const normalizedKey = rawKey.trim().toUpperCase();
  if (!normalizedKey) {
    return { found: false, valid: false, reason: 'License key is required.' };
  }

  // Optional environment-configured founder/enterprise keys (never hardcoded in repo)
  const envKeys = (process.env.FORENSICS_ADMIN_KEYS || '')
    .split(',')
    .map((k) => k.trim().toUpperCase())
    .filter(Boolean);
  if (envKeys.includes(normalizedKey)) {
    return {
      found: true,
      valid: true,
      record: {
        licenseKey: normalizedKey,
        planId: 'enterprise',
        planTitle: 'ForensicLens Pro Enterprise',
        tier: 'pro',
        status: 'active',
        customerEmail: 'admin@itservicesfreetown.com',
        orderNumber: null,
        expiresAt: null,
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    };
  }

  let foundRecord: ForensicsLicenseRecord | null = memoryFallbackLicenses.get(normalizedKey) || null;

  if (!foundRecord && (await ensureLicenseTable())) {
    const rows = await prisma.$queryRawUnsafe<
      Array<{
        licenseKey: string;
        planId: string;
        planTitle: string;
        tier: string;
        status: string;
        customerEmail: string;
        orderNumber: string | null;
        expiresAt: Date | string | null;
        createdAt: Date | string;
      }>
    >(
      `SELECT "licenseKey", "planId", "planTitle", "tier", "status", "customerEmail", "orderNumber", "expiresAt", "createdAt"
       FROM "ForensicsLicense" WHERE "licenseKey" = $1 LIMIT 1`,
      normalizedKey
    );

    if (rows[0]) {
      const r = rows[0];
      foundRecord = {
        licenseKey: r.licenseKey,
        planId: r.planId,
        planTitle: r.planTitle,
        tier: r.tier,
        status: r.status === 'revoked' ? 'revoked' : 'active',
        customerEmail: r.customerEmail,
        orderNumber: r.orderNumber,
        expiresAt: r.expiresAt ? new Date(r.expiresAt).toISOString() : null,
        createdAt: new Date(r.createdAt).toISOString(),
      };
    }
  }

  if (!foundRecord) {
    return { found: false, valid: false, reason: 'Invalid license key. Please check your purchase receipt.' };
  }
  if (foundRecord.status !== 'active') {
    return { found: true, valid: false, reason: 'This license key has been revoked.' };
  }
  if (foundRecord.expiresAt && new Date() > new Date(foundRecord.expiresAt)) {
    return { found: true, valid: false, reason: 'This license key has expired.' };
  }

  return { found: true, valid: true, record: foundRecord };
}
