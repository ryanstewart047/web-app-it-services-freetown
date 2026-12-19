import { NextRequest, NextResponse } from 'next/server';
import { canRunProtectedAutomation } from '@/lib/server/admin-session';
import { runBlogAutomationPipeline } from '@/lib/blog-automation/pipeline';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 60; // Max allowed execution time for Vercel serverless function

export async function GET(request: NextRequest) {
  if (!canRunProtectedAutomation(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const result = await runBlogAutomationPipeline({ maxArticles: 2, timeBudgetMs: 42000 });
    return NextResponse.json(result, { status: 200 });
  } catch (err: any) {
    console.error('[Cron Auto Draft] Execution failed:', err);
    return NextResponse.json({ success: false, error: err?.message || 'Cron execution failed' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!canRunProtectedAutomation(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const maxArticles = typeof body.maxArticles === 'number' ? body.maxArticles : 2;
    const timeBudgetMs = typeof body.timeBudgetMs === 'number' ? body.timeBudgetMs : 24000;

    const result = await runBlogAutomationPipeline({ maxArticles, timeBudgetMs });
    return NextResponse.json(result, { status: 200 });
  } catch (err: any) {
    console.error('[Manual Auto Draft] Execution failed:', err);
    return NextResponse.json({ success: false, error: err?.message || 'Manual worker failed' }, { status: 500 });
  }
}
