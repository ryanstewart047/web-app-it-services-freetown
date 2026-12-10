'use client'

import { useState } from 'react'

const videoPath = '/downloads/simguard-explainer.mp4'
const previewPath = '/simguard/video'

export default function VideoActions({ showPreviewLink = false }: { showPreviewLink?: boolean }) {
  const [copied, setCopied] = useState(false)

  async function shareVideo() {
    const url = new URL(previewPath, window.location.origin).toString()

    if (navigator.share) {
      try {
        await navigator.share({ title: 'SimGuard explainer video', url })
        return
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
      }
    }

    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="mt-6 flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={shareVideo}
        className="rounded-xl bg-[#0b1f3a] px-5 py-3 font-semibold text-white transition hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
      >
        {copied ? 'Link copied' : 'Share video'}
      </button>
      {showPreviewLink && (
        <a href={previewPath} className="text-sm font-medium text-teal-800 underline underline-offset-4">
          Open video preview
        </a>
      )}
    </div>
  )
}
