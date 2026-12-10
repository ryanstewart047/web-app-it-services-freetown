'use client'

type ReleaseDownloadButtonProps = {
  releaseId: string
  latest?: boolean
  label?: string
}

export default function ReleaseDownloadButton({
  releaseId,
  latest = false,
  label,
}: ReleaseDownloadButtonProps) {
  async function download() {
    try {
      await fetch('/api/simguard/download-click', { method: 'POST' })
    } catch {
      // Keep each APK downloadable if click counting is temporarily unavailable.
    }

    window.location.assign(
      `/api/simguard/download?release=${encodeURIComponent(releaseId)}`,
    )
  }

  return (
    <button
      type="button"
      onClick={download}
      className={
        latest
          ? 'inline-flex items-center justify-center rounded-lg bg-[#0b1f3a] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#16365e] focus:outline-none focus:ring-4 focus:ring-teal-200'
          : 'inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-teal-200'
      }
    >
      {label ?? (latest ? 'Download latest' : 'Download')}
    </button>
  )
}
