import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin, sanitizeText } from '@/lib/admin-guard';
import {
  createSurpriseReveal,
  getSurpriseReveals,
  removeSurpriseReveal,
  updateSurpriseRevealPayment,
} from '@/lib/surprise-reveal-storage';
import { DEFAULT_SURPRISE_SOUND_EFFECT, isSurpriseSoundEffect } from '@/lib/surprise-reveal-sounds';
import { emailTemplates, sendEmail } from '@/lib/email';
import { getTrustedAppUrl, validateSafeExternalUrl } from '@/lib/server/security';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const MAX_IMAGE_DATA_URL_BYTES = 8 * 1024 * 1024;

async function isImageUrl(value: string) {
  if (/^data:image\/(?:png|jpeg|jpg|webp|gif);base64,/i.test(value)) {
    const content = value.includes(',') ? value.split(',').pop() || '' : '';
    return Math.ceil((content.length * 3) / 4) <= MAX_IMAGE_DATA_URL_BYTES;
  }

  return (await validateSafeExternalUrl(value)) !== null;
}

function getPublicUrl(_request: NextRequest, code: string) {
  return getTrustedAppUrl(`/surprise/${encodeURIComponent(code)}`);
}

export async function GET(request: NextRequest) {
  const authError = requireAdmin(request);
  if (authError) return authError;

  try {
    const reveals = await getSurpriseReveals();
    return NextResponse.json({
      success: true,
      reveals: reveals.map((reveal) => ({ ...reveal, shareUrl: getPublicUrl(request, reveal.code) })),
    });
  } catch (error) {
    console.error('[Surprise Reveal Admin] Fetch error:', error);
    return NextResponse.json({ success: false, error: 'Unable to load Surprise Reveals.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const authError = requireAdmin(request);
  if (authError) return authError;

  try {
    const body = await request.json();
    const recipientName = sanitizeText(body.recipientName).slice(0, 90);
    const achievement = sanitizeText(body.achievement).slice(0, 160);
    const message = sanitizeText(body.message).slice(0, 500);
    const imageUrl = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';
    const requestedSoundEffect = typeof body.soundEffect === 'string' ? body.soundEffect : '';
    const soundEffect = requestedSoundEffect || DEFAULT_SURPRISE_SOUND_EFFECT;

    if (!recipientName) {
      return NextResponse.json({ success: false, error: 'Add the recipient\'s name.' }, { status: 400 });
    }
    if (!achievement) {
      return NextResponse.json({ success: false, error: 'Add the achievement to reveal.' }, { status: 400 });
    }
    if (!(await isImageUrl(imageUrl))) {
      return NextResponse.json({ success: false, error: 'Upload a valid raster image or paste a safe public image URL.' }, { status: 400 });
    }
    if (!isSurpriseSoundEffect(soundEffect)) {
      return NextResponse.json({ success: false, error: 'Choose a valid reveal sound.' }, { status: 400 });
    }

    const quiz = Array.isArray(body.quiz) ? body.quiz : undefined;
    const isVip = Boolean(body.isVip);

    const reveal = await createSurpriseReveal({ recipientName, achievement, message, imageUrl, soundEffect, quiz, isVip });
    return NextResponse.json({ success: true, reveal, shareUrl: getPublicUrl(request, reveal.code) }, { status: 201 });
  } catch (error) {
    console.error('[Surprise Reveal Admin] Create error:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Unable to create the Surprise Reveal.' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  const authError = requireAdmin(request);
  if (authError) return authError;

  try {
    const body = await request.json();
    const code = typeof body.code === 'string' ? body.code.trim() : '';
    const paymentStatus = body.paymentStatus === 'approved' ? 'approved' : 'pending';

    if (!code) {
      return NextResponse.json({ success: false, error: 'Reveal code is required.' }, { status: 400 });
    }

    const updated = await updateSurpriseRevealPayment(code, paymentStatus);
    if (!updated) {
      return NextResponse.json({ success: false, error: 'Surprise Reveal not found.' }, { status: 404 });
    }

    // If payment was just approved and customer email exists, automatically send Certificate email!
    if (paymentStatus === 'approved' && updated.customerEmail) {
      try {
        const certificateUrl = `${getPublicUrl(request, code)}/certificate`;
        const template = emailTemplates.surpriseCertificateApproved({
          recipientName: updated.recipientName,
          achievement: updated.achievement,
          certificateUrl,
          revealUrl: getPublicUrl(request, code),
          code: updated.code,
        });

        await sendEmail({
          to: updated.customerEmail,
          subject: template.subject,
          html: template.html,
          text: template.text,
        });
      } catch (emailErr) {
        console.warn('[Surprise Reveal Admin] Automatic certificate email send warning:', emailErr);
      }
    }

    return NextResponse.json({ success: true, reveal: updated });
  } catch (error) {
    console.error('[Surprise Reveal Admin] Patch payment error:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Unable to update payment status.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const authError = requireAdmin(request);
  if (authError) return authError;

  const code = new URL(request.url).searchParams.get('code') || '';
  if (!/^celebrate-[a-f0-9]{10}$/.test(code)) {
    return NextResponse.json({ success: false, error: 'Invalid Surprise Reveal.' }, { status: 400 });
  }

  try {
    const removed = await removeSurpriseReveal(code);
    if (!removed) {
      return NextResponse.json({ success: false, error: 'This Surprise Reveal no longer exists.' }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[Surprise Reveal Admin] Delete error:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Unable to remove the Surprise Reveal.' },
      { status: 500 }
    );
  }
}
