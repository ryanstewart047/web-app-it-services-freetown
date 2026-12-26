import { NextRequest, NextResponse } from 'next/server';
import { getSierraLeoneTechNews, SL_TECH_CATEGORIES } from '@/lib/server/sl-tech-news-finder';
import { requireAdmin } from '@/lib/admin-guard';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const authError = requireAdmin(request);
  if (authError) return authError;

  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q') || undefined;
    const category = searchParams.get('category') || undefined;
    const forceLive = searchParams.get('refresh') === 'true';
    const includeCuratedParam = searchParams.get('includeCurated');
    const includeCurated =
      includeCuratedParam === null ? undefined : includeCuratedParam === 'true';

    const result = await getSierraLeoneTechNews({
      query,
      category,
      forceLive,
      includeCurated,
    });

    return NextResponse.json(
      {
        success: true,
        total: result.total,
        publishedFilteredCount: result.publishedFilteredCount,
        message: result.message,
        categories: result.categories,
        topics: result.topics,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error: any) {
    console.error('[API /api/admin/blog/sl-tech-news] Error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to fetch tech news',
        message: 'No new story found due to a network error.',
        topics: [],
        publishedFilteredCount: 0,
        categories: [...SL_TECH_CATEGORIES],
      },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}

export async function POST(request: NextRequest) {
  const authError = requireAdmin(request);
  if (authError) return authError;

  try {
    const body = await request.json();
    const { query, category, includeCurated } = body;

    const result = await getSierraLeoneTechNews({
      query,
      category,
      forceLive: true,
      includeCurated: typeof includeCurated === 'boolean' ? includeCurated : undefined,
    });

    return NextResponse.json(
      {
        success: true,
        total: result.total,
        publishedFilteredCount: result.publishedFilteredCount,
        message: result.message,
        categories: result.categories,
        topics: result.topics,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error: any) {
    console.error('[API /api/admin/blog/sl-tech-news POST] Error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to search tech news',
        message: 'No new story found due to a network error.',
        topics: [],
      },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
