'use client'

import { useEffect, useState } from 'react'

export default function DownloadCount() {
  const [count, setCount] = useState<number | null>(null)

  useEffect(() => {
    fetch('/api/simguard/download-count', { cache: 'no-store' })
      .then((response) => {
        if (!response.ok) throw new Error('Count unavailable')
        return response.json() as Promise<{ clickCount: number }>
      })
      .then(({ clickCount }) => setCount(clickCount))
      .catch(() => setCount(null))
  }, [])

  async function handleDownloadClick() {
    try {
      const response = await fetch('/api/simguard/download-click', { method: 'POST' })
      if (response.ok) {
        const result = (await response.json()) as { clickCount: number }
        setCount(result.clickCount)
      }
    } catch {
      // Keep the download available if counting is temporarily unavailable.
    }

    window.location.assign('/api/simguard/download')
  }

  return (
    <>
      <button
        type="button"
        onClick={handleDownloadClick}
        className="mt-7 inline-flex items-center justify-center gap-3 rounded-xl bg-[#38D6C5] px-6 py-4 font-extrabold text-[#0B1F3A] shadow-lg transition hover:bg-teal-300 focus:outline-none focus:ring-4 focus:ring-teal-200"
      >
        <span aria-hidden="true">⬇</span>
        Download SimGuard APK
      </button>
      <p className="mt-3 text-sm text-slate-300">Android 8.0 or later · APK install</p>
      {count !== null && (
        <p
          aria-label={`Downloads: ${count.toLocaleString()}`}
          title="Downloads"
          className="mt-3 flex items-center gap-2 text-sm text-slate-300"
        >
          <span aria-hidden="true">⬇</span>
          <span>{count.toLocaleString()}</span>
        </p>
      )}
    </>
  )
}
