import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-guard';
import { hasAdminSession } from '@/lib/server/admin-session';
import { checkRateLimit, createRateLimitKey, getClientIp } from '@/lib/server/rate-limiter';

import {
  getAnalyticsData,
  getRepairByTrackingId,
  searchRepairsByCustomerInfo,
  updateRepair,
  createRepair,
  deleteRepair,
  generateTrackingId
} from '@/lib/server/analytics-store';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const trackingId = searchParams.get('trackingId');
    const status = searchParams.get('status');
    const customerName = searchParams.get('customerName');
    const customerEmail = searchParams.get('customerEmail');
    const customerPhone = searchParams.get('customerPhone');

    // If trackingId is provided, return public tracking view (strips raw admin notes & PII list)
    if (trackingId) {
      const repair = await getRepairByTrackingId(trackingId);
      if (!repair) {
        return NextResponse.json({ error: 'Repair not found' }, { status: 404 });
      }
      if (hasAdminSession(request)) {
        return NextResponse.json(repair);
      }
      return NextResponse.json({
        trackingId: repair.trackingId,
        customerName: repair.customerName,
        deviceType: repair.deviceType,
        deviceModel: repair.deviceModel,
        serviceType: repair.serviceType,
        issueDescription: repair.issueDescription,
        status: repair.status,
        paymentStatus: repair.paymentStatus,
        submissionDate: repair.submissionDate,
        estimatedCompletion: repair.estimatedCompletion,
        lastUpdated: repair.lastUpdated,
        totalCost: repair.totalCost,
        diagnosticNotes: repair.diagnosticNotes,
        diagnosticImages: repair.diagnosticImages,
        customerComments: repair.customerComments,
      });
    }

    // All bulk lookups / listings / revenue metrics are ADMIN ONLY
    const authError = requireAdmin(request);
    if (authError) return authError;

    // If customer info provided, search by customer details
    if (customerName || customerEmail || customerPhone) {
      const repairs = await searchRepairsByCustomerInfo({
        name: customerName || undefined,
        email: customerEmail || undefined,
        phone: customerPhone || undefined,
      });
      return NextResponse.json({ repairs, count: repairs.length });
    }

    const data = await getAnalyticsData();
    const repairs = status
      ? data.repairs.filter((repair) => repair.status === status)
      : data.repairs;

    const totalRepairs = data.repairs.length;
    const statusCounts = data.repairs.reduce((acc, repair) => {
      acc[repair.status] = (acc[repair.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const completedRepairs = data.repairs.filter((repair) =>
      repair.status === 'completed' && repair.estimatedCompletion
    );

    const averageCompletionTime = completedRepairs.reduce((total, repair) => {
      const submission = new Date(repair.submissionDate).getTime();
      const completion = new Date(repair.estimatedCompletion as string).getTime();
      return total + Math.max(0, completion - submission);
    }, 0);

    const totalRevenue = data.repairs
      .filter((repair) => repair.paymentStatus === 'paid' && typeof repair.totalCost === 'number')
      .reduce((sum, repair) => sum + (repair.totalCost ?? 0), 0);

    const mapRepairForResponse = (repair: any) => ({
      ...repair,
      issueSummary: repair.issueDescription,
      submissionDate: new Date(repair.submissionDate).toLocaleDateString(),
      estimatedCompletion: repair.estimatedCompletion ? new Date(repair.estimatedCompletion).toLocaleDateString() : undefined,
      lastUpdated: repair.lastUpdated ? new Date(repair.lastUpdated).toLocaleDateString() : undefined
    });

    const recentRepairs = [...repairs]
      .sort((a, b) => new Date(b.submissionDate).getTime() - new Date(a.submissionDate).getTime())
      .slice(0, 20)
      .map(mapRepairForResponse);

    const allRepairs = repairs.map(mapRepairForResponse);

    const averageCompletionDays = completedRepairs.length
      ? Math.round(averageCompletionTime / completedRepairs.length / (1000 * 60 * 60 * 24))
      : 0;

    return NextResponse.json({
      totalRepairs,
      statusCounts,
      averageCompletionDays,
      totalRevenue,
      recentRepairs,
      allRepairs
    });
  } catch (error) {
    console.error('Error retrieving repair analytics:', error);
    return NextResponse.json({ error: 'Failed to retrieve repair analytics' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const data = await request.json();

    if (data.action === 'create') {
      const ip = getClientIp(request.headers);
      const rate = checkRateLimit(createRateLimitKey(ip, 'repairs-create'), {
        maxRequests: 10,
        windowMs: 60 * 60 * 1000,
      });
      if (rate.isLimited && !hasAdminSession(request)) {
        return NextResponse.json({ error: 'Too many requests. Please try again later.' }, { status: 429 });
      }
      // SERVER-SIDE VALIDATION - Prevent invalid repair records ✅
      const required = ['customerName', 'email', 'phone', 'deviceType', 'issueDescription'];
      const missing = required.filter(field => !data[field] || data[field].toString().trim() === '');
      
      if (missing.length > 0) {
        console.error('[Repairs API] ❌ Validation failed - Missing:', missing);
        return NextResponse.json({
          success: false,
          error: 'Validation failed',
          message: `Required fields missing: ${missing.join(', ')}`,
          missingFields: missing
        }, { status: 400 });
      }

      // Email validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(data.email)) {
        return NextResponse.json({
          success: false,
          error: 'Invalid email',
          message: 'Please provide a valid email address'
        }, { status: 400 });
      }

      // Phone validation (min 8 digits)
      const phoneDigits = data.phone.replace(/\D/g, '');
      if (phoneDigits.length < 8) {
        return NextResponse.json({
          success: false,
          error: 'Invalid phone',
          message: 'Phone number must be at least 8 digits'
        }, { status: 400 });
      }

      // Name validation (min 2 characters)
      if (data.customerName.trim().length < 2) {
        return NextResponse.json({
          success: false,
          error: 'Invalid name',
          message: 'Customer name must be at least 2 characters'
        }, { status: 400 });
      }

      // Issue description validation (min 10 characters)
      if (data.issueDescription.trim().length < 10) {
        return NextResponse.json({
          success: false,
          error: 'Invalid description',
          message: 'Issue description must be at least 10 characters'
        }, { status: 400 });
      }

      const trackingId = typeof data.trackingId === 'string' && data.trackingId.trim()
        ? data.trackingId.trim()
        : generateTrackingId();

      const repair = await createRepair({
        trackingId,
        customerName: data.customerName.trim(),
        email: data.email.trim(),
        phone: data.phone.trim(),
        deviceType: data.deviceType.trim(),
        issueDescription: data.issueDescription.trim(),
        notes: data.notes || '',
        totalCost: typeof data.totalCost === 'number' ? data.totalCost : undefined,
        estimatedCompletion: data.estimatedCompletion,
        status: data.status,
        serviceType: data.serviceType,
        deviceModel: data.deviceModel,
        address: data.address
      });

      return NextResponse.json({
        success: true,
        trackingId: trackingId,
        repair,
        message: 'Repair booking created successfully'
      });
    } else if (data.action === 'update') {
      const authError = requireAdmin(request);
      if (authError) return authError;

      const updated = await updateRepair({
        trackingId: data.trackingId,
        status: data.status,
        paymentStatus: data.paymentStatus,
        notes: data.notes,
        estimatedCompletion: data.estimatedCompletion,
        totalCost: typeof data.totalCost === 'number' ? data.totalCost : undefined
      });

      if (!updated) {
        return NextResponse.json({ error: 'Repair not found' }, { status: 404 });
      }

      return NextResponse.json({
        success: true,
        repair: updated,
        message: 'Repair updated successfully'
      });

    } else if (data.action === 'delete') {
      const authError = requireAdmin(request);
      if (authError) return authError;

      const deleted = await deleteRepair(data.trackingId);

      if (!deleted) {
        return NextResponse.json({ error: 'Repair not found' }, { status: 404 });
      }

      return NextResponse.json({
        success: true,
        deletedRepair: deleted,
        message: 'Repair deleted successfully'
      });
    } else if (data.action === 'add_comment') {
      const trackingId = data.trackingId;
      const commentText = (data.comment || '').trim();
      const authorName = (data.authorName || 'Customer').trim().slice(0, 60);
      // Only authenticated admins can post staff-badged comments
      const isStaff = hasAdminSession(request) && Boolean(data.isStaff ?? true);

      if (!trackingId || !commentText) {
        return NextResponse.json({ error: 'Tracking ID and comment text are required' }, { status: 400 });
      }

      const existingRepair = await getRepairByTrackingId(trackingId);
      const newComment = {
        id: `cmt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        authorName,
        comment: commentText,
        isStaff,
        createdAt: new Date().toISOString()
      };

      let existingComments = existingRepair?.customerComments || [];
      if (typeof existingComments === 'string') {
        try { existingComments = JSON.parse(existingComments); } catch (_) { existingComments = []; }
      }
      if (!Array.isArray(existingComments)) existingComments = [];

      const updatedComments = [...existingComments, newComment];

      const updated = await updateRepair({
        trackingId,
        customerComments: updatedComments
      });

      return NextResponse.json({
        success: true,
        comment: newComment,
        customerComments: updatedComments,
        repair: updated || existingRepair,
        message: 'Comment added successfully'
      });
    } else if (data.action === 'delete_comment') {
      const authError = requireAdmin(request);
      if (authError) return authError;

      const trackingId = data.trackingId;
      const commentId = data.commentId;

      if (!trackingId || !commentId) {
        return NextResponse.json({ error: 'Tracking ID and comment ID are required' }, { status: 400 });
      }

      const existingRepair = await getRepairByTrackingId(trackingId);
      let existingComments = existingRepair?.customerComments || [];
      if (typeof existingComments === 'string') {
        try { existingComments = JSON.parse(existingComments); } catch (_) { existingComments = []; }
      }
      if (!Array.isArray(existingComments)) existingComments = [];

      const updatedComments = existingComments.filter((c: any) => c.id !== commentId);

      const updated = await updateRepair({
        trackingId,
        customerComments: updatedComments
      });

      return NextResponse.json({
        success: true,
        customerComments: updatedComments,
        repair: updated || existingRepair,
        message: 'Comment deleted successfully'
      });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('Error processing repair request:', error);
    return NextResponse.json({ error: 'Failed to process repair request' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const authError = requireAdmin(request);
  if (authError) return authError;

  try {
    const data = await request.json();
    const updated = await updateRepair({
      trackingId: data.trackingId,
      status: data.status,
      paymentStatus: data.paymentStatus,
      notes: data.notes,
      estimatedCompletion: data.estimatedCompletion,
      totalCost: typeof data.totalCost === 'number' ? data.totalCost : undefined,
      diagnosticImages: data.diagnosticImages,
      diagnosticNotes: data.diagnosticNotes,
      customerComments: data.customerComments
    });

    if (!updated) {
      return NextResponse.json({ error: 'Repair not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      repair: updated,
      message: 'Repair status updated successfully'
    });
  } catch (error) {
    console.error('Error updating repair status:', error);
    return NextResponse.json({ error: 'Failed to update repair status' }, { status: 500 });
  }
}