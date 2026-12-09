import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { latestSimGuardRelease, simGuardReleases } from '../../../simguard/releases'

export const runtime = 'nodejs'

export async function GET(request: Request) {
  const releaseId = new URL(request.url).searchParams.get('release')
  const release = releaseId
    ? simGuardReleases.find((candidate) => candidate.id === releaseId)
    : latestSimGuardRelease

  if (!release) {
    return new Response('SimGuard APK release not found', { status: 404 })
  }

  const apkPath = path.join(process.cwd(), 'public', 'downloads', release.filename)
  const apk = await readFile(apkPath)

  return new Response(apk, {
    headers: {
      'Content-Type': 'application/vnd.android.package-archive',
      'Content-Disposition': `attachment; filename="${release.filename}"`,
      'Content-Length': String(apk.byteLength),
      'Cache-Control': 'public, max-age=3600',
    },
  })
}
