import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hasAdminSession } from '@/lib/server/admin-session';
import { safeCompareStrings, validateSafeExternalUrl } from '@/lib/server/security';

function isAuthorizedMadinaAdmin(request: NextRequest, suppliedKey?: string | null): boolean {
  if (hasAdminSession(request)) return true;
  const expectedKey = process.env.MADINA_ADMIN_KEY || 'madina2025bridge';
  return Boolean(suppliedKey && safeCompareStrings(suppliedKey, expectedKey));
}

// GET - Fetch all project photos
export async function GET() {
  try {
    const photos = await prisma.projectPhoto.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ photos });
  } catch (error) {
    console.error('Error fetching project photos:', error);
    return NextResponse.json({ error: 'Failed to fetch photos' }, { status: 500 });
  }
}

// POST - Add a new project photo (admin only)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { imageUrl, caption, adminKey, verifyOnly } = body;

    if (!isAuthorizedMadinaAdmin(request, typeof adminKey === 'string' ? adminKey : null)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (verifyOnly) {
      return NextResponse.json({ ok: true });
    }

    if (!imageUrl || typeof imageUrl !== 'string') {
      return NextResponse.json({ error: 'Image URL is required' }, { status: 400 });
    }

    const validUrl = await validateSafeExternalUrl(imageUrl, { skipDnsLookup: true });
    if (!validUrl) {
      return NextResponse.json({ error: 'Invalid image URL' }, { status: 400 });
    }

    const photo = await prisma.projectPhoto.create({
      data: {
        imageUrl,
        caption: caption || null,
      },
    });

    return NextResponse.json({ photo }, { status: 201 });
  } catch (error) {
    console.error('Error creating project photo:', error);
    return NextResponse.json({ error: 'Failed to create photo' }, { status: 500 });
  }
}

// DELETE - Remove a project photo (admin)
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const adminKey = request.headers.get('x-admin-key') || searchParams.get('adminKey');

    if (!isAuthorizedMadinaAdmin(request, adminKey)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!id) {
      return NextResponse.json({ error: 'Photo ID is required' }, { status: 400 });
    }

    await prisma.projectPhoto.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting project photo:', error);
    return NextResponse.json({ error: 'Failed to delete photo' }, { status: 500 });
  }
}
