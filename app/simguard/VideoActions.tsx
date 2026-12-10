'use client'

import { useState } from 'react'

const videoPath = '/downloads/simguard-explainer.mp4'

export default function VideoActions() {
  const [copied, setCopied] = useState(false)

  async function shareVideo() {
    const url = new URL(videoPath, window.location.origin).toString()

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
      <a
        href={videoPath}
        download="SimGuard-explainer.mp4"
        className="rounded-xl border border-slate-300 px-5 py-3 font-semibold text-slate-900 transition hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
      >
        Download video
      </a>
      <a href={videoPath} target="_blank" rel="noreferrer" className="text-sm font-medium text-teal-800 underline underline-offset-4">
        Open direct video link
      </a>
    </div>
  )
}
