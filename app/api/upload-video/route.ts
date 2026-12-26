import { NextRequest, NextResponse } from 'next/server'
import { writeFile, mkdir } from 'fs/promises'
import { dirname } from 'path'
import { existsSync } from 'fs'
import { requireAdmin } from '@/lib/admin-guard'
import { detectSafeMediaExtension, resolveSafePublicPath } from '@/lib/server/security'

export async function POST(request: NextRequest) {
  const authError = requireAdmin(request)
  if (authError) return authError

  try {
    const formData = await request.formData()
    const file = formData.get('video') as File

    if (!file) {
      return NextResponse.json({ error: 'No video file provided' }, { status: 400 })
    }

    if (!file.type.startsWith('video/')) {
      return NextResponse.json({ error: 'Invalid file type. Must be a video file.' }, { status: 400 })
    }

    const maxSize = 10 * 1024 * 1024
    if (file.size > maxSize) {
      return NextResponse.json({ error: 'File too large. Maximum size is 10MB.' }, { status: 400 })
    }

    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)

    const safeExt = detectSafeMediaExtension(buffer, 'video')
    if (!safeExt) {
      return NextResponse.json(
        { error: 'Unsupported or corrupted video format. Only MP4, MOV, WebM, and OGV are permitted.' },
        { status: 400 }
      )
    }

    const timestamp = Date.now()
    const baseName = file.name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 50) || 'video'
    const filename = `${timestamp}-${baseName}.${safeExt}`

    const filepath = resolveSafePublicPath(filename, 'uploads/videos')
    if (!filepath) {
      return NextResponse.json({ error: 'Invalid upload path' }, { status: 400 })
    }

    const uploadsDir = dirname(filepath)
    if (!existsSync(uploadsDir)) {
      await mkdir(uploadsDir, { recursive: true })
    }

    await writeFile(filepath, buffer)
    const videoUrl = `/uploads/videos/${filename}`

    return NextResponse.json({
      videoUrl,
      message: 'Video uploaded successfully'
    })
  } catch (error) {
    console.error('Error uploading video:', error)
    return NextResponse.json(
      { error: 'Failed to upload video' },
      { status: 500 }
    )
  }
}
