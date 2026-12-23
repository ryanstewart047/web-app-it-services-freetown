import type { Metadata } from 'next'
import ReleaseDownloadButton from '../ReleaseDownloadButton'
import VideoActions from '../VideoActions'
import { latestSimGuardRelease } from '../releases'
import { SIMGUARD_APK_SEO_KEYWORDS } from '@/lib/seo-keywords'

const siteUrl = 'https://www.itservicesfreetown.com'
const previewUrl = `${siteUrl}/simguard/video`
const videoUrl = `${siteUrl}/downloads/simguard-explainer.mp4`
const previewImageUrl = `${siteUrl}/downloads/simguard-sim-change-hero.jpg?v=1`
const title = 'SimGuard APK Explainer Video | SIM Change Alerts for Android'
const description =
  'Watch and share the SimGuard APK animated explainer. See how the Android SIM monitoring app emails you when a SIM card is removed or replaced.'

export const metadata: Metadata = {
  title,
  description,
  keywords: [...SIMGUARD_APK_SEO_KEYWORDS],
  alternates: { canonical: previewUrl },
  openGraph: {
    type: 'website',
    url: previewUrl,
    siteName: 'SimGuard',
    title,
    description,
    images: [{ url: previewImageUrl, width: 1376, height: 768, alt: 'Illustration of SimGuard detecting a SIM card change' }],
    videos: [{ url: videoUrl, type: 'video/mp4' }],
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
    images: [previewImageUrl],
  },
}

const videoJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'VideoObject',
  name: 'SimGuard APK explainer video',
  description,
  keywords: SIMGUARD_APK_SEO_KEYWORDS.join(', '),
  thumbnailUrl: previewImageUrl,
  contentUrl: videoUrl,
  embedUrl: previewUrl,
}

export default function SimGuardVideoPage() {
  return (
    <main className="min-h-screen bg-[#eef3f8] px-4 py-8 sm:px-6 sm:py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(videoJsonLd) }} />
      <article className="mx-auto max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl">
        <div className="bg-[#0b1f3a] px-6 py-7 text-white sm:px-8">
          <a href="/simguard" className="text-sm font-bold text-teal-200 hover:text-white">
            SimGuard
          </a>
          <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">SIM change alerts, explained.</h1>
          <p className="mt-2 text-sm leading-6 text-slate-300">
            Watch the animated overview of how SimGuard helps you stay informed.
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <video
            className="mx-auto aspect-video w-full rounded-2xl bg-slate-950 object-contain"
            controls
            playsInline
            preload="metadata"
            poster="/downloads/simguard-sim-change-hero.jpg"
            aria-label="SimGuard animated explainer video"
          >
            <source src="/downloads/simguard-explainer.mp4" type="video/mp4" />
            Your browser does not support embedded video. Open the video file to watch it.
          </video>
          <VideoActions />
          <a
            href="/downloads/simguard-explainer.mp4"
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-900 transition hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          >
            Play video on this device
          </a>
          <div className="mt-6 rounded-2xl bg-teal-50 p-4 sm:p-5">
            <h2 className="font-bold text-slate-950">Get SimGuard for Android</h2>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              Install the latest APK to receive email alerts when Android detects a SIM change.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <ReleaseDownloadButton releaseId={latestSimGuardRelease.id} latest label="Download SimGuard APK" />
              <a href="/simguard" className="text-sm font-semibold text-teal-800 underline underline-offset-4">
                App details and releases
              </a>
            </div>
          </div>
          <p className="mt-4 text-xs leading-5 text-slate-500">
            Hosted by SimGuard; the preview plays in the page, or open the video file in your device browser.
          </p>
        </div>
      </article>
    </main>
  )
}
