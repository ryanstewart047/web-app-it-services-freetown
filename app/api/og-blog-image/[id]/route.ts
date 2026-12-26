import fs from 'fs'
import path from 'path'
import { NextRequest, NextResponse } from 'next/server'
import { fetchPublishedBlogPosts } from '@/lib/github-blog-storage'
import { getPrimaryImage } from '../../../blog/blog-utils'
import { resolveSafePublicPath, safeServerFetch } from '@/lib/server/security'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

function getBaseUrl(request: NextRequest) {
  return (
    request.nextUrl.origin ||
    process.env.NEXT_PUBLIC_BASE_URL ||
    'https://www.itservicesfreetown.com'
  ).replace(/\/$/, '')
}

function detectImageContentType(bytes: Uint8Array, fallback: string) {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg'
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return 'image/png'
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
    return 'image/webp'
  }
  if (bytes.length >= 6 && String.fromCharCode(...Array.from(bytes.slice(0, 6))).startsWith('GIF')) {
    return 'image/gif'
  }
  return fallback.startsWith('image/') && !fallback.toLowerCase().includes('svg') ? fallback.split(';')[0] : 'image/jpeg'
}

function getFallbackResponse(baseUrl: string): NextResponse {
  try {
    const fallbackPath = path.join(process.cwd(), 'public', 'assets', 'images', 'slide01.jpg')
    if (fs.existsSync(fallbackPath)) {
      const buffer = fs.readFileSync(fallbackPath)
      return new NextResponse(buffer, {
        status: 200,
        headers: {
          'Content-Type': 'image/jpeg',
          'Content-Length': buffer.length.toString(),
          'Cache-Control': 'public, max-age=3600',
          'Content-Disposition': 'inline',
          'X-Content-Type-Options': 'nosniff',
        },
      })
    }
  } catch {}

  return NextResponse.redirect(`${baseUrl}/assets/images/slide01.jpg`)
}

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const baseUrl = getBaseUrl(request)

  try {
    const posts = await fetchPublishedBlogPosts()
    const post = posts.find((entry) => entry.id === params.id)
    const image = post ? getPrimaryImage(post) : undefined

    if (!image) {
      return getFallbackResponse(baseUrl)
    }

    if (image.startsWith('data:')) {
      const match = image.match(/^data:([^;,]+)(;base64)?,(.*)$/)
      if (!match) return getFallbackResponse(baseUrl)

      const declaredType = match[1] || 'image/jpeg'
      const isBase64 = Boolean(match[2])
      const payload = match[3] || ''
      const buffer = isBase64
        ? Buffer.from(payload, 'base64')
        : Buffer.from(decodeURIComponent(payload), 'utf8')

      if (buffer.length === 0) return getFallbackResponse(baseUrl)

      return new NextResponse(buffer, {
        status: 200,
        headers: {
          'Content-Type': detectImageContentType(buffer, declaredType),
          'Content-Length': buffer.length.toString(),
          'Cache-Control': 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400',
          'Content-Disposition': 'inline',
          'X-Content-Type-Options': 'nosniff',
        },
      })
    }

    if (image.startsWith('/') && !image.startsWith('//')) {
      const localPath = resolveSafePublicPath(image)
      if (localPath && fs.existsSync(localPath)) {
        const buffer = fs.readFileSync(localPath)
        return new NextResponse(buffer, {
          status: 200,
          headers: {
            'Content-Type': detectImageContentType(buffer, 'image/jpeg'),
            'Content-Length': buffer.length.toString(),
            'Cache-Control': 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400',
            'Content-Disposition': 'inline',
            'X-Content-Type-Options': 'nosniff',
          },
        })
      }
      return NextResponse.redirect(`${baseUrl}${image}`)
    }

    if (/^https?:\/\//i.test(image)) {
      const upstream = await safeServerFetch(image, {
        headers: {
          Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
          'User-Agent': 'BridgeTechBlogOGPreview/1.0',
        },
        cache: 'no-store',
        timeoutMs: 10000,
      })
      if (upstream.ok) {
        const buffer = Buffer.from(await upstream.arrayBuffer())
        if (buffer.length > 0 && buffer.length <= 12 * 1024 * 1024) {
          return new NextResponse(buffer, {
            status: 200,
            headers: {
              'Content-Type': detectImageContentType(buffer, upstream.headers.get('content-type') || ''),
              'Content-Length': buffer.length.toString(),
              'Cache-Control': 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400',
              'Content-Disposition': 'inline',
              'X-Content-Type-Options': 'nosniff',
            },
          })
        }
      }
    }
  } catch (err) {
    console.error('[API og-blog-image] Error resolving OG image:', err)
  }

  return getFallbackResponse(baseUrl)
}
