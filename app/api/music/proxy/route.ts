import { NextRequest, NextResponse } from 'next/server';
import { safeServerFetch } from '@/lib/server/security';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const audioUrl = searchParams.get('url');
    const rawFilename = searchParams.get('filename') || 'full_track.mp3';
    const filename = rawFilename.replace(/[^a-zA-Z0-9._-]/g, '_');
    const isDownload = searchParams.get('download') === '1';

    if (!audioUrl) {
      return NextResponse.json({ error: 'Missing audio URL parameter' }, { status: 400 });
    }

    const clientRange = request.headers.get('range');
    const headers: Record<string, string> = {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
    };

    if (clientRange) {
      headers['Range'] = clientRange;
    }

    const audioRes = await safeServerFetch(audioUrl, { headers, timeoutMs: 15000 });

    if (!audioRes.ok || !audioRes.body) {
      return NextResponse.json(
        { error: 'Failed to fetch audio stream' },
        { status: audioRes.status || 502 }
      );
    }

    const contentType = (audioRes.headers.get('content-type') || 'audio/mpeg').toLowerCase();
    // Only allow audio or binary media streams — never proxy text/html or SVG
    if (
      !contentType.startsWith('audio/') &&
      !contentType.startsWith('video/') &&
      !contentType.startsWith('application/octet-stream')
    ) {
      return NextResponse.json(
        { error: 'Upstream URL did not return an audio media stream' },
        { status: 415 }
      );
    }

    const contentLength = audioRes.headers.get('content-length');
    const contentRange = audioRes.headers.get('content-range');

    const responseHeaders: Record<string, string> = {
      'Content-Type': contentType,
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'public, max-age=86400',
      'X-Content-Type-Options': 'nosniff',
      'Content-Disposition': `${isDownload ? 'attachment' : 'inline'}; filename="${encodeURIComponent(filename)}"`,
    };

    if (contentLength) responseHeaders['Content-Length'] = contentLength;
    if (contentRange) responseHeaders['Content-Range'] = contentRange;

    return new NextResponse(audioRes.body as any, {
      status: audioRes.status,
      headers: responseHeaders,
    });
  } catch (error: any) {
    const message = error?.message || '';
    const status = message.includes('Blocked unsafe') ? 403 : 500;
    console.error('Audio proxy error:', message);
    return NextResponse.json({ error: status === 403 ? message : 'Failed to proxy audio stream' }, { status });
  }
}
