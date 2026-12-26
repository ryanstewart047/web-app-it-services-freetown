import { NextRequest, NextResponse } from 'next/server';
import { uploadSocialShareMedia } from '@/lib/short-url-storage';
import { hasAdminSession } from '@/lib/server/admin-session';
import { detectSafeMediaExtension } from '@/lib/server/security';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

function sanitizeFileName(fileName: unknown, ext: string) {
  const value = typeof fileName === 'string' ? fileName.replace(/\.[^.]+$/, '') : 'social-preview';
  const safeBase =
    value
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '') || 'social-preview';
  return `${safeBase}.${ext}`;
}

function getBase64ByteSize(dataUrl: string) {
  const clean = dataUrl.includes(',') ? dataUrl.split(',').pop() || '' : dataUrl;
  return Math.ceil((clean.length * 3) / 4);
}

export async function POST(request: NextRequest) {
  try {
    if (!hasAdminSession(request)) {
      return NextResponse.json({ success: false, error: 'Admin authentication is required.' }, { status: 401 });
    }

    const contentType = request.headers.get('content-type') || '';
    let base64Content = '';
    let rawFileName: unknown = 'social-preview';
    let buffer: Buffer;

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const file = formData.get('file');

      if (!(file instanceof File) || file.size === 0) {
        return NextResponse.json({ success: false, error: 'Upload an image file.' }, { status: 400 });
      }
      if (!file.type.startsWith('image/')) {
        return NextResponse.json({ success: false, error: 'Only image uploads are supported.' }, { status: 400 });
      }
      if (file.size > MAX_IMAGE_BYTES) {
        return NextResponse.json({ success: false, error: 'Image files must be 8MB or smaller.' }, { status: 413 });
      }

      buffer = Buffer.from(await file.arrayBuffer());
      const safeExt = detectSafeMediaExtension(buffer, 'image');
      if (!safeExt) {
        return NextResponse.json({ success: false, error: 'Only PNG, JPG, GIF, or WebP images are supported.' }, { status: 400 });
      }
      const mimeMap: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp' };
      base64Content = `data:${mimeMap[safeExt]};base64,${buffer.toString('base64')}`;
      rawFileName = sanitizeFileName(file.name, safeExt);
    } else {
      const body = await request.json();
      base64Content = typeof body.image === 'string' ? body.image : '';

      if (!base64Content.startsWith('data:image/')) {
        return NextResponse.json({ success: false, error: 'Upload a valid image.' }, { status: 400 });
      }
      if (getBase64ByteSize(base64Content) > MAX_IMAGE_BYTES) {
        return NextResponse.json({ success: false, error: 'Image files must be 8MB or smaller.' }, { status: 413 });
      }

      const rawBase64 = base64Content.includes(',') ? base64Content.split(',').pop() || '' : '';
      buffer = Buffer.from(rawBase64, 'base64');
      const safeExt = detectSafeMediaExtension(buffer, 'image');
      if (!safeExt) {
        return NextResponse.json({ success: false, error: 'Only PNG, JPG, GIF, or WebP images are supported.' }, { status: 400 });
      }
      const mimeMap: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp' };
      base64Content = `data:${mimeMap[safeExt]};base64,${buffer.toString('base64')}`;
      rawFileName = sanitizeFileName(body.fileName, safeExt);
    }

    const upload = await uploadSocialShareMedia(base64Content, String(rawFileName));
    const isInlineImage = upload.url.startsWith('data:');

    return NextResponse.json({
      success: true,
      fileName: upload.fileName,
      inline: isInlineImage,
      ...(isInlineImage ? {} : { url: upload.url }),
    });
  } catch (error) {
    console.error('[Social Share Media] Upload error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Could not upload the social preview image.',
      },
      { status: 500 }
    );
  }
}
