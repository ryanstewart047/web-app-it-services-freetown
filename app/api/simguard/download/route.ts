import { readFile } from 'node:fs/promises'
import path from 'node:path'

export const runtime = 'nodejs'

export async function GET() {
  const apkPath = path.join(process.cwd(), 'public', 'downloads', 'SimGuard.apk')
  const apk = await readFile(apkPath)

  return new Response(apk, {
    headers: {
      'Content-Type': 'application/vnd.android.package-archive',
      'Content-Disposition': 'attachment; filename="SimGuard.apk"',
      'Content-Length': String(apk.byteLength),
      'Cache-Control': 'public, max-age=3600',
    },
  })
}
