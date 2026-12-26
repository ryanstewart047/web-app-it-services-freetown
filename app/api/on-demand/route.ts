import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import {
  getOnDemandRequests,
  saveOnDemandRequest,
  updateOnDemandRequest,
  deleteOnDemandRequest,
  getOnDemandPros,
  getOnDemandPro,
  saveOnDemandPro,
  updateOnDemandPro,
  deleteOnDemandPro,
  getOnDemandStats,
  getCategoryImageOverrides,
  saveCategoryImageOverride,
  resetCategoryImageOverride,
} from '@/lib/on-demand-storage';
import { captureEmailLead } from '@/lib/email-leads';
import { requireAdmin } from '@/lib/admin-guard';
import { checkRateLimit, createRateLimitKey, getClientIp } from '@/lib/server/rate-limiter';
import { detectSafeMediaExtension, resolveSafePublicPath, safeCompareStrings } from '@/lib/server/security';
import { sendEmail } from '@/lib/email';

function sanitizeProForClient(pro: any) {
  if (!pro) return pro;
  const { password, resetCode, resetCodeExpiresAt, ...safePro } = pro;
  return { ...safePro, hasPassword: Boolean(password) };
}

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0',
  'Pragma': 'no-cache',
  'Expires': '0',
};

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');

    if (type === 'category_images') {
      const categoryImages = await getCategoryImageOverrides();
      return NextResponse.json({ success: true, overrides: categoryImages }, { headers: NO_CACHE_HEADERS });
    }

    const authError = requireAdmin(request);
    if (authError) return authError;

    if (type === 'requests') {
      const requests = await getOnDemandRequests();
      return NextResponse.json({ success: true, requests }, { headers: NO_CACHE_HEADERS });
    }

    if (type === 'pros') {
      const pros = await getOnDemandPros();
      return NextResponse.json({ success: true, pros }, { headers: NO_CACHE_HEADERS });
    }

    if (type === 'stats') {
      const stats = await getOnDemandStats();
      return NextResponse.json({ success: true, stats }, { headers: NO_CACHE_HEADERS });
    }

    const [requests, pros, stats, categoryImages] = await Promise.all([
      getOnDemandRequests(),
      getOnDemandPros(),
      getOnDemandStats(),
      getCategoryImageOverrides(),
    ]);

    return NextResponse.json({
      success: true,
      requests,
      pros,
      stats,
      categoryImages,
    }, { headers: NO_CACHE_HEADERS });
  } catch (error: any) {
    console.error('Error fetching on-demand data:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch on-demand data' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const action = body.action;

    // ── 1. Customer Submits a Service Job Request ─────────────────────────────
    if (action === 'create_request') {
      const {
        category,
        categoryTitle,
        customerName,
        phone,
        whatsapp,
        email,
        locationArea,
        addressDetails,
        urgency,
        problemDescription,
        preferredDate,
        preferredTime,
      } = body;

      if (!customerName?.trim() || !phone?.trim() || !problemDescription?.trim()) {
        return NextResponse.json(
          { success: false, error: 'Customer name, phone number, and problem description are required.' },
          { status: 400, headers: NO_CACHE_HEADERS }
        );
      }

      const created = await saveOnDemandRequest({
        category: category || 'other',
        categoryTitle: categoryTitle || 'Specialized Service',
        customerName: customerName.trim(),
        phone: phone.trim(),
        whatsapp: (whatsapp || phone).trim(),
        email: email?.trim() || undefined,
        locationArea: locationArea || 'Freetown',
        addressDetails: addressDetails?.trim() || '',
        urgency: urgency || '24h',
        problemDescription: problemDescription.trim(),
        preferredDate,
        preferredTime,
        status: 'pending',
        platformCommissionRate: 0.15, // 15% platform commission
        paymentStatus: 'pending',
      });

      // Capture email lead if email provided
      if (email && email.includes('@')) {
        try {
          await captureEmailLead({
            email: email.trim(),
            name: customerName.trim(),
            phone: phone.trim(),
            source: 'appointment',
          });
        } catch {}
      }

      return NextResponse.json(
        { success: true, request: created, trackingId: created.id },
        { status: 201, headers: NO_CACHE_HEADERS }
      );
    }

    // ── 2. Artisan / Pro Registration ─────────────────────────────────────────
    if (action === 'register_pro') {
      const {
        fullName,
        phone,
        password,
        whatsapp,
        email,
        address,
        mobileMoneyNumber,
        mobileMoneyProvider,
        primaryTrade,
        secondarySkills,
        yearsOfExperience,
        coverageAreas,
        nationalIdNumber,
        profilePhoto,
        idCardFrontPhoto,
        idCardBackPhoto,
        idCardPhoto,
        onboardingPaymentRef,
        bioOrWorkSummary,
      } = body;

      if (!fullName?.trim() || !phone?.trim() || !primaryTrade?.trim()) {
        return NextResponse.json(
          { success: false, error: 'Full name, phone number, and primary trade are required.' },
          { status: 400, headers: NO_CACHE_HEADERS }
        );
      }

      if (!address?.trim()) {
        return NextResponse.json(
          { success: false, error: 'Residential / physical address in Freetown is required.' },
          { status: 400, headers: NO_CACHE_HEADERS }
        );
      }

      const created = await saveOnDemandPro({
        fullName: fullName.trim(),
        phone: phone.trim(),
        password: password?.trim() || undefined,
        whatsapp: (whatsapp || phone).trim(),
        email: email?.trim() || undefined,
        address: address.trim(),
        mobileMoneyNumber: (mobileMoneyNumber || phone).trim(),
        mobileMoneyProvider: mobileMoneyProvider || 'orange',
        primaryTrade: primaryTrade.trim(),
        secondarySkills: secondarySkills?.trim() || undefined,
        yearsOfExperience: yearsOfExperience || 1,
        coverageAreas: Array.isArray(coverageAreas) && coverageAreas.length > 0 ? coverageAreas : ['Central Freetown'],
        nationalIdNumber: nationalIdNumber?.trim() || undefined,
        profilePhoto: profilePhoto || undefined,
        idCardFrontPhoto: idCardFrontPhoto || idCardPhoto || undefined,
        idCardBackPhoto: idCardBackPhoto || undefined,
        idCardPhoto: idCardFrontPhoto || idCardPhoto || undefined,
        onboardingFeeAmount: 30, // 30 Leones commitment fee
        onboardingFeeStatus: onboardingPaymentRef ? 'pending_verification' : 'unpaid',
        onboardingPaymentRef: onboardingPaymentRef?.trim() || undefined,
        status: 'pending_review',
        bioOrWorkSummary: bioOrWorkSummary?.trim() || undefined,
      });

      // Capture email lead if provided
      if (email && email.includes('@')) {
        try {
          await captureEmailLead({
            email: email.trim(),
            name: fullName.trim(),
            phone: phone.trim(),
            source: 'appointment',
          });
        } catch {}
      }

      return NextResponse.json(
        { success: true, pro: created, proId: created.id },
        { status: 201, headers: NO_CACHE_HEADERS }
      );
    }

    // ── 3. Artisan Sign In ───────────────────────────────────────────────────
    if (action === 'login_pro') {
      const ip = getClientIp(request.headers);
      const limit = checkRateLimit(createRateLimitKey(ip, 'on-demand-login'), {
        maxRequests: 10,
        windowMs: 15 * 60 * 1000,
      });
      if (limit.isLimited) {
        return NextResponse.json(
          { success: false, error: 'Too many login attempts. Please try again in 15 minutes.' },
          { status: 429, headers: NO_CACHE_HEADERS }
        );
      }

      const { phone, password } = body;
      if (!phone?.trim()) {
        return NextResponse.json(
          { success: false, error: 'Phone number is required.' },
          { status: 400, headers: NO_CACHE_HEADERS }
        );
      }

      const allPros = await getOnDemandPros();
      const cleanPhone = phone.trim().replace(/\s+/g, '');
      const pro = allPros.find(p => {
        const pPhone = p.phone.replace(/\s+/g, '');
        return pPhone === cleanPhone || pPhone.endsWith(cleanPhone.slice(-8)) || p.id.toLowerCase() === cleanPhone.toLowerCase();
      });

      if (!pro) {
        return NextResponse.json(
          { success: false, error: 'No artisan profile found with this phone number. Please register first.' },
          { status: 404, headers: NO_CACHE_HEADERS }
        );
      }

      if (pro.status === 'blocked') {
        return NextResponse.json(
          { success: false, error: 'Your account has been blocked by administration. Please contact BridgeTech support at 076210320 / 088294631.' },
          { status: 403, headers: NO_CACHE_HEADERS }
        );
      }

      if (pro.status === 'suspended') {
        return NextResponse.json(
          { success: false, error: 'Your account is temporarily suspended by administration. Please contact BridgeTech support at 076210320.' },
          { status: 403, headers: NO_CACHE_HEADERS }
        );
      }

      if (pro.password) {
        if (typeof password !== 'string' || !password.trim() || !safeCompareStrings(password.trim(), pro.password)) {
          return NextResponse.json(
            { success: false, error: 'Incorrect password. Please try again.' },
            { status: 401, headers: NO_CACHE_HEADERS }
          );
        }
      }

      if (pro.mustChangePassword && pro.tempPasswordExpiresAt) {
        if (new Date() > new Date(pro.tempPasswordExpiresAt)) {
          return NextResponse.json(
            {
              success: false,
              error: 'This temporary reset PIN has expired (valid for 24 hours). Please contact BridgeTech support (076210320) or use password recovery.',
              isExpiredPin: true,
            },
            { status: 401, headers: NO_CACHE_HEADERS }
          );
        }
      }

      if (pro.mustChangePassword) {
        return NextResponse.json(
          {
            success: true,
            requiresPasswordChange: true,
            proId: pro.id,
            proName: pro.fullName,
            phone: pro.phone,
            message: 'Temporary PIN verified. You must set a new permanent password on your first login to access the dashboard.',
          },
          { headers: NO_CACHE_HEADERS }
        );
      }

      const allRequests = await getOnDemandRequests();
      const assignedJobs = allRequests.filter(r => r.assignedProId === pro.id);

      return NextResponse.json(
        { success: true, pro: sanitizeProForClient(pro), assignedJobs },
        { headers: NO_CACHE_HEADERS }
      );
    }

    // ── 3b. Artisan First-Login: Change Temporary Password ────────────────────
    if (action === 'set_permanent_password') {
      const { proId, currentPassword, newPassword } = body;
      if (!proId || !newPassword?.trim()) {
        return NextResponse.json(
          { success: false, error: 'Artisan ID and new permanent password are required.' },
          { status: 400, headers: NO_CACHE_HEADERS }
        );
      }

      if (newPassword.trim().length < 4) {
        return NextResponse.json(
          { success: false, error: 'New password must be at least 4 characters or digits.' },
          { status: 400, headers: NO_CACHE_HEADERS }
        );
      }

      const pro = await getOnDemandPro(proId);
      if (!pro) {
        return NextResponse.json({ success: false, error: 'Artisan profile not found.' }, { status: 404, headers: NO_CACHE_HEADERS });
      }

      if (pro.password) {
        if (typeof currentPassword !== 'string' || !safeCompareStrings(currentPassword.trim(), pro.password)) {
          return NextResponse.json(
            { success: false, error: 'Current temporary PIN does not match.' },
            { status: 401, headers: NO_CACHE_HEADERS }
          );
        }
      }

      if (pro.tempPasswordExpiresAt && new Date() > new Date(pro.tempPasswordExpiresAt)) {
        return NextResponse.json(
          { success: false, error: 'Temporary PIN has expired. Please contact support or request a new reset code.' },
          { status: 401, headers: NO_CACHE_HEADERS }
        );
      }

      const updatedPro = await updateOnDemandPro(pro.id, {
        password: newPassword.trim(),
        mustChangePassword: false,
        tempPasswordExpiresAt: null as any,
        resetCode: undefined,
        resetCodeExpiresAt: undefined,
      });

      const allRequests = await getOnDemandRequests();
      const assignedJobs = allRequests.filter(r => r.assignedProId === pro.id);

      return NextResponse.json(
        {
          success: true,
          message: 'Permanent password saved successfully! You are now logged in.',
          pro: sanitizeProForClient(updatedPro),
          assignedJobs,
        },
        { headers: NO_CACHE_HEADERS }
      );
    }

    // ── 4. Request Password Reset Code (Email-only OTP; never returns code in JSON) ──
    if (action === 'request_reset_code') {
      const ip = getClientIp(request.headers);
      const limit = checkRateLimit(createRateLimitKey(ip, 'on-demand-reset-req'), {
        maxRequests: 5,
        windowMs: 15 * 60 * 1000,
      });
      if (limit.isLimited) {
        return NextResponse.json(
          { success: false, error: 'Too many reset code requests. Please wait 15 minutes.' },
          { status: 429, headers: NO_CACHE_HEADERS }
        );
      }

      const { identifier, deliveryMethod, delivery } = body;
      const requestedMethod = deliveryMethod || delivery || 'email';
      if (!identifier?.trim()) {
        return NextResponse.json(
          { success: false, error: 'Phone number or email address is required.' },
          { status: 400, headers: NO_CACHE_HEADERS }
        );
      }

      const allPros = await getOnDemandPros();
      const cleanInput = identifier.trim().toLowerCase().replace(/\s+/g, '');
      const pro = allPros.find(p => {
        const pPhone = p.phone.replace(/\s+/g, '');
        const pWa = (p.whatsapp || '').replace(/\s+/g, '');
        const pEmail = (p.email || '').toLowerCase().trim();
        return (
          pPhone === cleanInput ||
          pPhone.endsWith(cleanInput.slice(-8)) ||
          pWa === cleanInput ||
          pWa.endsWith(cleanInput.slice(-8)) ||
          pEmail === cleanInput ||
          p.id.toLowerCase() === cleanInput
        );
      });

      if (!pro) {
        return NextResponse.json(
          { success: false, error: 'No account found matching this phone number or email.' },
          { status: 404, headers: NO_CACHE_HEADERS }
        );
      }

      if (!pro.email || !pro.email.includes('@')) {
        return NextResponse.json(
          { success: false, error: 'No verified email address is linked to this account. Please contact BridgeTech Admin support (+232 33 399391).' },
          { status: 400, headers: NO_CACHE_HEADERS }
        );
      }

      const code = crypto.randomInt(100000, 1000000).toString();
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

      await updateOnDemandPro(pro.id, {
        resetCode: code,
        resetCodeExpiresAt: expiresAt,
      });

      await sendEmail({
        to: pro.email,
        subject: 'BridgeTech On-Demand Artisan Password Reset Code',
        html: `<p>Hello ${pro.fullName},</p><p>Your 6-digit password reset code is: <strong style="font-size:20px;letter-spacing:3px">${code}</strong></p><p>It expires in 15 minutes.</p>`,
        text: `Your BridgeTech password reset code is ${code}. It expires in 15 minutes.`,
      });

      const [user, domain] = pro.email.split('@');
      const maskedTarget = `${user.slice(0, 2)}***@${domain}`;

      return NextResponse.json(
        {
          success: true,
          message: `Reset code sent to your registered email (${maskedTarget}).`,
          deliveryMethod: requestedMethod,
          target: maskedTarget,
          maskedTarget,
          proId: pro.id,
        },
        { headers: NO_CACHE_HEADERS }
      );
    }

    // ── 5. Verify Reset Code & Set New Password ──────────────────────────────
    if (action === 'verify_reset_code') {
      const ip = getClientIp(request.headers);
      const limit = checkRateLimit(createRateLimitKey(ip, 'on-demand-reset-verify'), {
        maxRequests: 8,
        windowMs: 15 * 60 * 1000,
      });
      if (limit.isLimited) {
        return NextResponse.json(
          { success: false, error: 'Too many verification attempts. Please try again later.' },
          { status: 429, headers: NO_CACHE_HEADERS }
        );
      }

      const { identifier, code, newPassword } = body;
      if (!identifier?.trim() || !code?.trim() || !newPassword?.trim()) {
        return NextResponse.json(
          { success: false, error: 'Phone/email, 6-digit verification code, and new password are required.' },
          { status: 400, headers: NO_CACHE_HEADERS }
        );
      }

      if (newPassword.trim().length < 4) {
        return NextResponse.json(
          { success: false, error: 'New password must be at least 4 characters/digits.' },
          { status: 400, headers: NO_CACHE_HEADERS }
        );
      }

      const allPros = await getOnDemandPros();
      const cleanInput = identifier.trim().toLowerCase().replace(/\s+/g, '');
      const pro = allPros.find(p => {
        const pPhone = p.phone.replace(/\s+/g, '');
        const pWa = (p.whatsapp || '').replace(/\s+/g, '');
        const pEmail = (p.email || '').toLowerCase().trim();
        return (
          pPhone === cleanInput ||
          pPhone.endsWith(cleanInput.slice(-8)) ||
          pWa === cleanInput ||
          pWa.endsWith(cleanInput.slice(-8)) ||
          pEmail === cleanInput ||
          p.id.toLowerCase() === cleanInput
        );
      });

      if (!pro) {
        return NextResponse.json(
          { success: false, error: 'Account not found.' },
          { status: 404, headers: NO_CACHE_HEADERS }
        );
      }

      if (!pro.resetCode) {
        return NextResponse.json(
          { success: false, error: 'No active reset code found. Please request a new code.' },
          { status: 400, headers: NO_CACHE_HEADERS }
        );
      }

      if (pro.resetCodeExpiresAt && new Date() > new Date(pro.resetCodeExpiresAt)) {
        return NextResponse.json(
          { success: false, error: 'The reset code has expired. Please request a new code.' },
          { status: 400, headers: NO_CACHE_HEADERS }
        );
      }

      if (!safeCompareStrings(pro.resetCode.trim(), code.trim())) {
        return NextResponse.json(
          { success: false, error: 'Incorrect 6-digit verification code. Please check and try again.' },
          { status: 400, headers: NO_CACHE_HEADERS }
        );
      }

      const updatedPro = await updateOnDemandPro(pro.id, {
        password: newPassword.trim(),
        mustChangePassword: false,
        tempPasswordExpiresAt: null as any,
        resetCode: undefined,
        resetCodeExpiresAt: undefined,
      });

      const allRequests = await getOnDemandRequests();
      const assignedJobs = allRequests.filter(r => r.assignedProId === pro.id);

      return NextResponse.json(
        {
          success: true,
          message: 'Password successfully updated! You are now signed in.',
          pro: sanitizeProForClient(updatedPro),
          assignedJobs,
        },
        { headers: NO_CACHE_HEADERS }
      );
    }

    // ── 6. Admin Reset Pro Password Directly (ADMIN ONLY) ────────────────────
    if (action === 'admin_reset_password') {
      const authError = requireAdmin(request);
      if (authError) return authError;
      const { id, newPassword, expiryHours = 24 } = body;
      if (!id || !newPassword?.trim()) {
        return NextResponse.json(
          { success: false, error: 'Pro ID and new password are required.' },
          { status: 400, headers: NO_CACHE_HEADERS }
        );
      }

      const tempExpiresAt = new Date(Date.now() + (Number(expiryHours) || 24) * 60 * 60 * 1000).toISOString();

      const updatedPro = await updateOnDemandPro(id, {
        password: newPassword.trim(),
        mustChangePassword: true,
        tempPasswordExpiresAt: tempExpiresAt,
        resetCode: undefined,
        resetCodeExpiresAt: undefined,
      });

      if (!updatedPro) {
        return NextResponse.json({ success: false, error: 'Pro not found.' }, { status: 404, headers: NO_CACHE_HEADERS });
      }

      return NextResponse.json(
        {
          success: true,
          message: `Temporary PIN for ${updatedPro.fullName} reset to ${newPassword.trim()}. It expires in ${expiryHours}h and must be changed on first login.`,
          pro: updatedPro,
          tempPasswordExpiresAt: tempExpiresAt,
          mustChangePassword: true,
        },
        { headers: NO_CACHE_HEADERS }
      );
    }

    // ── 7. Admin Update Pro (ADMIN ONLY) ────────────────────────────────────
    if (action === 'update_pro') {
      const authError = requireAdmin(request);
      if (authError) return authError;
      const { id, action: _action, ...updates } = body;
      if (!id) {
        return NextResponse.json({ success: false, error: 'Pro ID is required' }, { status: 400, headers: NO_CACHE_HEADERS });
      }
      if (updates.status && typeof updates.status === 'string') {
        updates.status = updates.status.trim() as any;
      }

      const updated = await updateOnDemandPro(id, updates);
      if (!updated) {
        return NextResponse.json({ success: false, error: 'Pro not found' }, { status: 404, headers: NO_CACHE_HEADERS });
      }

      return NextResponse.json({ success: true, pro: updated }, { headers: NO_CACHE_HEADERS });
    }

    // ── 8. Update Service Category Image (Local Upload / URL) ───────────────
    if (action === 'update_category_image') {
      const authError = requireAdmin(request);
      if (authError) return authError;

      const { categoryId, imageUrl, imageBase64 } = body;
      const safeCategoryId = typeof categoryId === 'string' ? categoryId.replace(/[^a-zA-Z0-9_-]/g, '') : '';
      if (!safeCategoryId) {
        return NextResponse.json(
          { success: false, error: 'Valid Category ID is required' },
          { status: 400, headers: NO_CACHE_HEADERS }
        );
      }

      let finalUrl = imageUrl;

      // Handle local image file upload (Base64 raster images only; reject SVG)
      if (imageBase64 && typeof imageBase64 === 'string') {
        const trimmed = imageBase64.trim();
        const commaIdx = trimmed.indexOf(',');

        if (commaIdx !== -1 && trimmed.startsWith('data:image/')) {
          const rawBase64 = trimmed.slice(commaIdx + 1).replace(/\s/g, '');
          const buffer = Buffer.from(rawBase64, 'base64');
          const safeExt = detectSafeMediaExtension(buffer, 'image');
          if (!safeExt) {
            return NextResponse.json(
              { success: false, error: 'Only PNG, JPG, GIF, or WebP images are permitted.' },
              { status: 400, headers: NO_CACHE_HEADERS }
            );
          }

          try {
            const safeFilename = `${safeCategoryId}-${Date.now()}.${safeExt}`;
            const filePath = resolveSafePublicPath(safeFilename, 'uploads/on-demand');
            if (!filePath) {
              return NextResponse.json({ success: false, error: 'Invalid upload path' }, { status: 400, headers: NO_CACHE_HEADERS });
            }
            const uploadsDir = path.dirname(filePath);
            if (!fs.existsSync(uploadsDir)) {
              fs.mkdirSync(uploadsDir, { recursive: true });
            }
            fs.writeFileSync(filePath, buffer);
            finalUrl = `/uploads/on-demand/${safeFilename}`;
          } catch (fsErr) {
            console.warn('Filesystem write failed, falling back to direct base64 data URL in DB:', fsErr);
            finalUrl = trimmed;
          }
        } else if (trimmed.startsWith('https://') || trimmed.startsWith('http://') || (trimmed.startsWith('/') && !trimmed.startsWith('//'))) {
          finalUrl = trimmed;
        }
      }

      if (!finalUrl || typeof finalUrl !== 'string') {
        return NextResponse.json(
          { success: false, error: 'Valid image URL or local photo upload is required' },
          { status: 400, headers: NO_CACHE_HEADERS }
        );
      }

      const overrides = await saveCategoryImageOverride(safeCategoryId, finalUrl.trim());
      return NextResponse.json({
        success: true,
        categoryId: safeCategoryId,
        imageUrl: finalUrl.trim(),
        overrides,
        message: 'Service category photo updated successfully',
      }, { headers: NO_CACHE_HEADERS });
    }

    // ── 9. Revert Service Category Image to Default ─────────────────────────
    if (action === 'reset_category_image') {
      const authError = requireAdmin(request);
      if (authError) return authError;
      const { categoryId } = body;
      if (!categoryId) {
        return NextResponse.json(
          { success: false, error: 'Category ID is required' },
          { status: 400, headers: NO_CACHE_HEADERS }
        );
      }

      const overrides = await resetCategoryImageOverride(categoryId);
      return NextResponse.json({
        success: true,
        categoryId,
        overrides,
        message: 'Reverted service category photo to default',
      }, { headers: NO_CACHE_HEADERS });
    }

    // ── 10. Fetch All Category Image Overrides ──────────────────────────────
    if (action === 'get_category_images') {
      const overrides = await getCategoryImageOverrides();
      return NextResponse.json({
        success: true,
        overrides,
      }, { headers: NO_CACHE_HEADERS });
    }

    return NextResponse.json(
      { success: false, error: 'Invalid action specified' },
      { status: 400, headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    console.error('Error in on-demand POST handler:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Operation failed' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const action = body.action;

    if (action === 'get_category_images') {
      const overrides = await getCategoryImageOverrides();
      return NextResponse.json({
        success: true,
        overrides,
      }, { headers: NO_CACHE_HEADERS });
    }

    const authError = requireAdmin(request);
    if (authError) return authError;

    // ── Update Service Request ──────────────────────────────────────────────
    if (action === 'update_request') {
      const { id, ...updates } = body;
      if (!id) {
        return NextResponse.json({ success: false, error: 'Request ID is required' }, { status: 400 });
      }

      const updated = await updateOnDemandRequest(id, updates);
      if (!updated) {
        return NextResponse.json({ success: false, error: 'Request not found' }, { status: 404 });
      }

      return NextResponse.json({ success: true, request: updated }, { headers: NO_CACHE_HEADERS });
    }

    // ── Update Pro / Artisan Details & Fee Verification ─────────────────────
    if (action === 'update_pro') {
      const { id, action: _action, ...updates } = body;
      if (!id) {
        return NextResponse.json({ success: false, error: 'Pro ID is required' }, { status: 400, headers: NO_CACHE_HEADERS });
      }
      if (updates.status && typeof updates.status === 'string') {
        updates.status = updates.status.trim() as any;
      }

      const updated = await updateOnDemandPro(id, updates);
      if (!updated) {
        return NextResponse.json({ success: false, error: 'Pro not found' }, { status: 404, headers: NO_CACHE_HEADERS });
      }

      return NextResponse.json({ success: true, pro: updated }, { headers: NO_CACHE_HEADERS });
    }

    // ── 8. Update Service Category Image (Local Upload / URL) ───────────────
    if (action === 'update_category_image') {
      const authError = requireAdmin(request);
      if (authError) return authError;

      const { categoryId, imageUrl, imageBase64 } = body;
      const safeCategoryId = typeof categoryId === 'string' ? categoryId.replace(/[^a-zA-Z0-9_-]/g, '') : '';
      if (!safeCategoryId) {
        return NextResponse.json(
          { success: false, error: 'Valid Category ID is required' },
          { status: 400, headers: NO_CACHE_HEADERS }
        );
      }

      let finalUrl = imageUrl;

      // Handle local image file upload (Base64 raster images only; reject SVG)
      if (imageBase64 && typeof imageBase64 === 'string') {
        const trimmed = imageBase64.trim();
        const commaIdx = trimmed.indexOf(',');

        if (commaIdx !== -1 && trimmed.startsWith('data:image/')) {
          const rawBase64 = trimmed.slice(commaIdx + 1).replace(/\s/g, '');
          const buffer = Buffer.from(rawBase64, 'base64');
          const safeExt = detectSafeMediaExtension(buffer, 'image');
          if (!safeExt) {
            return NextResponse.json(
              { success: false, error: 'Only PNG, JPG, GIF, or WebP images are permitted.' },
              { status: 400, headers: NO_CACHE_HEADERS }
            );
          }

          try {
            const safeFilename = `${safeCategoryId}-${Date.now()}.${safeExt}`;
            const filePath = resolveSafePublicPath(safeFilename, 'uploads/on-demand');
            if (!filePath) {
              return NextResponse.json({ success: false, error: 'Invalid upload path' }, { status: 400, headers: NO_CACHE_HEADERS });
            }
            const uploadsDir = path.dirname(filePath);
            if (!fs.existsSync(uploadsDir)) {
              fs.mkdirSync(uploadsDir, { recursive: true });
            }
            fs.writeFileSync(filePath, buffer);
            finalUrl = `/uploads/on-demand/${safeFilename}`;
          } catch (fsErr) {
            console.warn('Filesystem write failed, falling back to direct base64 data URL in DB:', fsErr);
            finalUrl = trimmed;
          }
        } else if (trimmed.startsWith('https://') || trimmed.startsWith('http://') || (trimmed.startsWith('/') && !trimmed.startsWith('//'))) {
          finalUrl = trimmed;
        }
      }

      if (!finalUrl || typeof finalUrl !== 'string') {
        return NextResponse.json(
          { success: false, error: 'Valid image URL or local photo upload is required' },
          { status: 400, headers: NO_CACHE_HEADERS }
        );
      }

      const overrides = await saveCategoryImageOverride(safeCategoryId, finalUrl.trim());
      return NextResponse.json({
        success: true,
        categoryId: safeCategoryId,
        imageUrl: finalUrl.trim(),
        overrides,
        message: 'Service category photo updated successfully',
      }, { headers: NO_CACHE_HEADERS });
    }

    // ── 9. Revert Service Category Image to Default ─────────────────────────
    if (action === 'reset_category_image') {
      const authError = requireAdmin(request);
      if (authError) return authError;
      const { categoryId } = body;
      if (!categoryId) {
        return NextResponse.json(
          { success: false, error: 'Category ID is required' },
          { status: 400, headers: NO_CACHE_HEADERS }
        );
      }

      const overrides = await resetCategoryImageOverride(categoryId);
      return NextResponse.json({
        success: true,
        categoryId,
        overrides,
        message: 'Reverted service category photo to default',
      }, { headers: NO_CACHE_HEADERS });
    }

    // ── 10. Fetch All Category Image Overrides ──────────────────────────────
    if (action === 'get_category_images') {
      const overrides = await getCategoryImageOverrides();
      return NextResponse.json({
        success: true,
        overrides,
      }, { headers: NO_CACHE_HEADERS });
    }

    return NextResponse.json({ success: false, error: 'Invalid action specified' }, { status: 400 });
  } catch (error: any) {
    console.error('Error in on-demand PUT handler:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Update failed' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const authError = requireAdmin(request);
  if (authError) return authError;

  try {
    const body = await request.json();
    const { action, id } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: 'ID is required' }, { status: 400 });
    }

    if (action === 'delete_request') {
      const deleted = await deleteOnDemandRequest(id);
      return NextResponse.json({ success: deleted }, { headers: NO_CACHE_HEADERS });
    }

    if (action === 'delete_pro') {
      const deleted = await deleteOnDemandPro(id);
      return NextResponse.json({ success: deleted }, { headers: NO_CACHE_HEADERS });
    }

    return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
  } catch (error: any) {
    console.error('Error in on-demand DELETE handler:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
