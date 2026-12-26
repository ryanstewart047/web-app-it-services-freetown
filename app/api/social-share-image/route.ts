import fs from 'fs';
import path from 'path';
import { NextRequest, NextResponse } from 'next/server';
import { getShortUrlRecord } from '@/lib/short-url-storage';
import { getSurpriseReveal } from '@/lib/surprise-reveal-storage';
import { getTrustedAppUrl, resolveSafePublicPath, safeServerFetch } from '@/lib/server/security';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function getBaseUrl() {
  return getTrustedAppUrl();
}

function normalizeExternalImage(image: string) {
  if (image.includes('github.com') && image.includes('/blob/')) {
    return image
      .replace('https://github.com/', 'https://raw.githubusercontent.com/')
      .replace('/blob/', '/')
      .replace(/[?&]raw=true/, '');
  }

  return image;
}

function detectImageContentType(bytes: Uint8Array, fallback: string) {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return 'image/png';
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }
  if (bytes.length >= 6 && String.fromCharCode(...Array.from(bytes.slice(0, 6))).startsWith('GIF')) {
    return 'image/gif';
  }

  return fallback.startsWith('image/') && !fallback.toLowerCase().includes('svg') ? fallback.split(';')[0] : 'image/jpeg';
}

function getFallbackBuffer(baseUrl: string): NextResponse {
  try {
    const fallbackPath = path.join(process.cwd(), 'public', 'assets', 'images', 'slide01.jpg');
    if (fs.existsSync(fallbackPath)) {
      const buffer = fs.readFileSync(fallbackPath);
      return new NextResponse(buffer, {
        status: 200,
        headers: {
          'Content-Type': 'image/jpeg',
          'Content-Length': buffer.length.toString(),
          'Cache-Control': 'public, max-age=3600',
          'Content-Disposition': 'inline',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    }
  } catch {}

  return NextResponse.redirect(`${baseUrl}/assets/images/slide01.jpg`);
}

async function proxyExternalImage(url: string, baseUrl: string) {
  try {
    const response = await safeServerFetch(url, {
      headers: {
        Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
        'User-Agent': 'BridgeTechSocialPreview/1.0',
      },
      cache: 'no-store',
      timeoutMs: 10000,
    });

    if (!response.ok) {
      return getFallbackBuffer(baseUrl);
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.length === 0 || buffer.length > 12 * 1024 * 1024) {
      return getFallbackBuffer(baseUrl);
    }

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': detectImageContentType(buffer, response.headers.get('content-type') || ''),
        'Content-Length': buffer.length.toString(),
        'Cache-Control': 'public, max-age=31536000, immutable',
        'Content-Disposition': 'inline',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return getFallbackBuffer(baseUrl);
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code') || searchParams.get('id') || '';
  const revealCode = searchParams.get('reveal') || '';
  const baseUrl = getBaseUrl();

  if (!code && !revealCode) {
    return getFallbackBuffer(baseUrl);
  }

  let image: string | undefined;

  // Check short URLs first
  if (code) {
    const record = await getShortUrlRecord(code);
    image = record?.metadata?.image?.trim();
  }

  // If not found in short URLs or if it's a reveal link, check surprise reveals
  if (!image) {
    const targetRevealCode = revealCode || (code.startsWith('celebrate-') ? code : '');
    if (targetRevealCode) {
      const reveal = await getSurpriseReveal(targetRevealCode);
      image = reveal?.imageUrl?.trim();
    }
  }

  if (!image) {
    return getFallbackBuffer(baseUrl);
  }

  // 1. Data URL (Base64 or URI encoded)
  if (image.startsWith('data:')) {
    const match = image.match(/^data:([^;,]+)(;base64)?,(.*)$/);

    if (!match) {
      return getFallbackBuffer(baseUrl);
    }

    const declaredContentType = match[1] || 'image/jpeg';
    const isBase64 = Boolean(match[2]);
    const payload = match[3] || '';

    try {
      const buffer = isBase64
        ? Buffer.from(payload, 'base64')
        : Buffer.from(decodeURIComponent(payload), 'utf8');

      if (buffer.length === 0) {
        return getFallbackBuffer(baseUrl);
      }

      const contentType = detectImageContentType(buffer, declaredContentType);

      return new NextResponse(buffer, {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Content-Length': buffer.length.toString(),
          'Cache-Control': 'public, max-age=31536000, immutable',
          'Content-Disposition': 'inline',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    } catch {
      return getFallbackBuffer(baseUrl);
    }
  }

  // 2. Local public file path (strictly confined under /public)
  if (image.startsWith('/') && !image.startsWith('//')) {
    try {
      const localPath = resolveSafePublicPath(image);
      if (localPath && fs.existsSync(localPath)) {
        const buffer = fs.readFileSync(localPath);
        const contentType = detectImageContentType(buffer, 'image/jpeg');

        return new NextResponse(buffer, {
          status: 200,
          headers: {
            'Content-Type': contentType,
            'Content-Length': buffer.length.toString(),
            'Cache-Control': 'public, max-age=31536000, immutable',
            'Content-Disposition': 'inline',
            'X-Content-Type-Options': 'nosniff',
          },
        });
      }
    } catch {}

    return NextResponse.redirect(`${baseUrl}${image}`);
  }

  // 3. External HTTP/HTTPS image URL
  if (/^https?:\/\//i.test(image)) {
    return proxyExternalImage(normalizeExternalImage(image), baseUrl);
  }

  return getFallbackBuffer(baseUrl);
}
