export interface Comment {
  id: string
  author: string
  content: string
  timestamp: Date
}

export interface MediaItem {
  id: string
  type: 'image' | 'video'
  url: string
  caption?: string
  isOg?: boolean
}

export interface BlogPost {
  id: string
  title: string
  content: string
  author: string
  date: string
  publishedAt?: string
  updatedAt?: string
  image?: string
  media?: MediaItem[]
  likes: number
  dislikes: number
  comments: Comment[]
}

export type BlogFilter = 'all' | 'latest' | 'popular' | 'discussed'

const NAMED_HTML_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  rsquo: "'",
  lsquo: "'",
  rdquo: '"',
  ldquo: '"',
  ndash: '–',
  mdash: '—',
  hellip: '…',
}

/** Decode common named and numeric HTML entities into plain text characters. */
export function decodeHtmlEntities(text: string): string {
  return text.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, entity: string) => {
    const lower = entity.toLowerCase()
    if (lower.startsWith('#x')) {
      const codePoint = Number.parseInt(lower.slice(2), 16)
      return Number.isFinite(codePoint) ? String.fromCodePoint(codePoint) : match
    }
    if (lower.startsWith('#')) {
      const codePoint = Number.parseInt(lower.slice(1), 10)
      return Number.isFinite(codePoint) ? String.fromCodePoint(codePoint) : match
    }
    return NAMED_HTML_ENTITIES[lower] ?? match
  })
}

export function stripHtml(content: string) {
  return decodeHtmlEntities(content.replace(/<[^>]*>?/g, ' '))
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Derive a clean, publication-safe subject title from an AI prompt or explicit topic title.
 * Strips prompt imperatives ("Write a practical...", "Investigate and write...", source instructions)
 * so raw editorial prompts never leak into published articles, summaries, or captions.
 */
export function cleanPromptSubject(
  rawPrompt: string,
  explicitTitle?: string,
  matchedTitle?: string
): string {
  const promptVerbPattern =
    /^(?:please\s+)?(?:investigate(?:\s+and\s+write)?|write|create|draft|generate|compose|produce|prepare)\s+(?:a|an|the)?\s*(?:[^:.?!\n]{0,80}?\b(?:blog\s+post|blog\s+article|feature(?:\s+story|\s+article)?|article|story|guide|advisory|report|post|briefing|analysis)\b)\s*(?:about|on|regarding|detailing|explaining|covering|discussing|analyzing|examining|for|:)?\s*/i

  const editorialTrailingSentencePattern =
    /\.\s+(?:analyze|discuss|cover|explain|detail|outline|highlight|incorporate|provide|include|cite|offer)\b[\s\S]*$/i

  const sanitizeCandidate = (input?: string): string => {
    if (!input) return ''
    let cleaned = stripHtml(input)
      .replace(/\(Source:[\s\S]*?\)/gi, '')
      .replace(/\s+/g, ' ')
      .trim()

    cleaned = cleaned.replace(promptVerbPattern, '').trim()
    cleaned = cleaned.replace(editorialTrailingSentencePattern, '').trim()
    cleaned = cleaned.replace(/^["'“”‘’]+|["'“”‘’.]+$/g, '').trim()
    if (!cleaned) return ''
    return cleaned.charAt(0).toUpperCase() + cleaned.slice(1)
  }

  const fromExplicit = sanitizeCandidate(explicitTitle)
  if (fromExplicit.length >= 6) return fromExplicit.slice(0, 180)

  const fromMatched = sanitizeCandidate(matchedTitle)
  if (fromMatched.length >= 6) return fromMatched.slice(0, 180)

  const fromPrompt = sanitizeCandidate(rawPrompt)
  if (fromPrompt.length >= 6) return fromPrompt.slice(0, 180)

  return 'Sierra Leone Technology & Digital Infrastructure Update'
}

export function getExcerpt(content: string, maxLength = 180) {
  const plainText = stripHtml(content)

  if (plainText.length <= maxLength) {
    return plainText
  }

  return `${plainText.slice(0, maxLength).trim()}...`
}

export function getReadingTime(content: string) {
  const wordCount = stripHtml(content).split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.round(wordCount / 220))
}

export function formatLongDate(dateString: string) {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

export function formatShortDate(dateString: string) {
  return new Date(dateString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function formatCommentDate(date: Date) {
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)

  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`
  if (hours < 24) return `${hours}h ago`
  if (days < 7) return `${days}d ago`

  return date.toLocaleDateString()
}

function toAbsoluteBlogAssetUrl(url: string, baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://www.itservicesfreetown.com') {
  const normalizedBase = baseUrl.replace(/\/$/, '')
  const decoded = decodeHtmlEntities(url.trim())
  if (decoded.startsWith('/')) {
    return `${normalizedBase}${decoded}`
  }
  if (decoded.includes('github.com') && decoded.includes('/blob/')) {
    return decoded
      .replace('https://github.com/', 'https://raw.githubusercontent.com/')
      .replace('/blob/', '/')
      .replace(/[?&]raw=true/, '')
  }
  return decoded
}

export function getPrimaryImage(post: Partial<BlogPost>) {
  // 1. Explicit user-selected OG / featured share image takes highest priority
  const explicitOgImage = post.media?.find((item) => item.type === 'image' && item.isOg && item.url)?.url
  if (explicitOgImage) {
    return toAbsoluteBlogAssetUrl(explicitOgImage)
  }

  // 2. Explicit post.image field if provided
  if (post.image) {
    return toAbsoluteBlogAssetUrl(post.image)
  }

  // 3. First image in media gallery
  const mediaImage = post.media?.find((item) => item.type === 'image' && item.url)?.url
  if (mediaImage) {
    return toAbsoluteBlogAssetUrl(mediaImage)
  }

  // 4. First inline <img> inside article HTML content
  if (post.content) {
    const imgMatch =
      post.content.match(/<img[^>]+src=["']([^"']+)["']/i) ||
      post.content.match(/<img[^>]+src=([^>\s]+)/i)

    if (imgMatch && imgMatch[1]) {
      return toAbsoluteBlogAssetUrl(imgMatch[1])
    }
  }

  return undefined
}

/**
 * Returns a clean version token when a post has been edited after initial publication.
 * Used to bust WhatsApp/Facebook link-preview caches cleanly via ?v=<version>.
 */
export function getPostShareVersion(post: Partial<BlogPost>): string | undefined {
  if (!post.updatedAt) return undefined
  const updatedMs = Date.parse(post.updatedAt)
  const publishedMs = post.publishedAt ? Date.parse(post.publishedAt) : Number.NaN

  if (!Number.isFinite(updatedMs)) return undefined
  if (Number.isFinite(publishedMs) && Math.abs(updatedMs - publishedMs) <= 5000) {
    return undefined
  }

  return String(Math.floor(updatedMs / 1000))
}

/**
 * Builds the URL used by Share buttons, appending ?v=<updatedAt> if the post was edited
 * so WhatsApp/Facebook fetch the updated OG image instead of serving a cached pre-edit preview.
 */
export function buildShareablePostUrl(
  origin: string,
  post: Partial<BlogPost> & { id: string }
): string {
  const base = `${origin.replace(/\/$/, '')}/blog/${post.id}`
  const version = getPostShareVersion(post)
  return version ? `${base}?v=${encodeURIComponent(version)}` : base
}

export const BLOG_SHARE_LINKS = [
  { label: 'Facebook page', url: 'https://www.facebook.com/itservicefreetown' },
  { label: 'TikTok', url: 'https://www.tiktok.com/@itservicesfreetown' },
  { label: 'Free digital tool', url: 'https://www.itservicesfreetown.com/digital-tools' },
  { label: 'Shop Used phones and laptops', url: 'https://www.itservicesfreetown.com/marketplace' },
] as const

/**
 * Formats the complete share caption so every copied or shared OG post link
 * includes BridgeTech's social follow links, free digital tools, and marketplace.
 */
export function buildBlogShareMessage(shareUrl: string, postTitle?: string): string {
  const linksBlock = BLOG_SHARE_LINKS.map((item) => `• ${item.label}: ${item.url}`).join('\n')
  const trimmedTitle = postTitle?.trim()
  const header = trimmedTitle ? `${trimmedTitle}\n${shareUrl}` : shareUrl
  return `${header}\n\nFollow & Explore BridgeTech:\n${linksBlock}`
}

/**
 * Resolves a share-crawler-safe HTTPS image URL for OpenGraph / Twitter / JSON-LD.
 * Uploaded data:image/... URIs, plain http:// URLs, GitHub raw/blob URLs, and URLs
 * with spaces or '&' are served through /api/og-blog-image/[id]?v=... on our own domain
 * so WhatsApp/Facebook always get a clean first-party image URL that updates on edits.
 */
export function resolveOgShareImageUrl(
  post: Partial<BlogPost>,
  postId: string,
  baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://www.itservicesfreetown.com'
): string {
  const normalizedBase = baseUrl.replace(/\/$/, '')
  const primaryImg = getPrimaryImage(post)
  if (!primaryImg) {
    return `${normalizedBase}/assets/images/slide01.jpg`
  }

  const normalized = toAbsoluteBlogAssetUrl(primaryImg, normalizedBase)
  const needsFirstPartyProxy =
    normalized.startsWith('data:') ||
    normalized.startsWith('http://') ||
    normalized.includes('github.com') ||
    normalized.includes('raw.githubusercontent.com') ||
    /[&\s]|%20/i.test(normalized)

  if (needsFirstPartyProxy) {
    const rawStamp = post.updatedAt || post.publishedAt || post.date || '1'
    const parsedMs = Date.parse(rawStamp)
    const version = Number.isFinite(parsedMs)
      ? String(Math.floor(parsedMs / 1000))
      : encodeURIComponent(rawStamp)
    return `${normalizedBase}/api/og-blog-image/${encodeURIComponent(postId)}?v=${version}`
  }

  return normalized
}

export function getVideoEmbed(url: string): { type: 'iframe' | 'video'; src: string } {
  if (!url) return { type: 'video', src: '' }
  // YouTube: watch?v=, youtu.be/, shorts/, embed/
  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  )
  if (ytMatch) {
    return { type: 'iframe', src: `https://www.youtube.com/embed/${ytMatch[1]}?rel=0` }
  }
  // Vimeo
  const vimeoMatch = url.match(/vimeo\.com\/(\d+)/)
  if (vimeoMatch) {
    return { type: 'iframe', src: `https://player.vimeo.com/video/${vimeoMatch[1]}` }
  }
  // Facebook
  if (url.includes('facebook.com') || url.includes('fb.watch')) {
    return {
      type: 'iframe',
      src: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=0&autoplay=0`,
    }
  }
  // Direct file (mp4, webm, mov, etc.)
  return { type: 'video', src: url }
}

export function getPrimaryVideo(post: Partial<BlogPost>): string | undefined {
  const mediaVideo = post.media?.find((item) => item.type === 'video')?.url
  if (mediaVideo) {
    if (mediaVideo.startsWith('/')) {
      const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://www.itservicesfreetown.com'
      return `${baseUrl}${mediaVideo}`
    }
    return mediaVideo
  }

  if (post.content) {
    const videoMatch = post.content.match(/<video[^>]+src=["']([^"']+)["']/i) || 
                       post.content.match(/<source[^>]+src=["']([^"']+)["']/i) ||
                       post.content.match(/<iframe[^>]+src=["']([^"']+)["']/i) ||
                       post.content.match(/(https?:\/\/[^\s"'<>]+\.(?:mp4|webm|mov))/i) ||
                       post.content.match(/(https?:\/\/(?:www\.)?(?:youtube\.com|youtu\.be)[^\s"'<>]+)/i)
    
    if (videoMatch && videoMatch[1]) {
      let videoUrl = videoMatch[1]
      if (videoUrl.startsWith('/')) {
        const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://www.itservicesfreetown.com'
        return `${baseUrl}${videoUrl}`
      }
      return videoUrl
    }
  }

  return undefined
}

export function hasVideo(post: Partial<BlogPost>): boolean {
  return !!getPrimaryVideo(post)
}

export function getPostCategory(post: Pick<BlogPost, 'title' | 'content'>) {
  const haystack = `${post.title} ${stripHtml(post.content)}`.toLowerCase()

  if (/(repair|replace|fix|broken|screen|battery)/.test(haystack)) {
    return 'Expert Guide'
  }

  if (/(backup|data|privacy|security|protect|password)/.test(haystack)) {
    return 'Data Care'
  }

  if (/(best|top|buy|choose|compare|review)/.test(haystack)) {
    return 'Buying Advice'
  }

  if (/(iphone|android|laptop|computer|mobile|device)/.test(haystack)) {
    return 'Device Tips'
  }

  return 'Tech Insight'
}

export function sortPosts(posts: BlogPost[], filter: BlogFilter) {
  const rankedPosts = [...posts]

  if (filter === 'latest' || filter === 'all') {
    return rankedPosts.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    )
  }

  if (filter === 'popular') {
    return rankedPosts.sort((a, b) => {
      const scoreA = a.likes * 2 + a.comments.length - a.dislikes
      const scoreB = b.likes * 2 + b.comments.length - b.dislikes
      return scoreB - scoreA
    })
  }

  return rankedPosts.sort((a, b) => b.comments.length - a.comments.length)
}
