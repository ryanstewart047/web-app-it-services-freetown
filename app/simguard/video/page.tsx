import type { Metadata } from 'next'
import VideoActions from '../VideoActions'

const siteUrl = 'https://www.itservicesfreetown.com'
const previewUrl = `${siteUrl}/simguard/video`
const videoUrl = `${siteUrl}/downloads/simguard-explainer.mp4`
const previewImageUrl = `${siteUrl}/downloads/simguard-sim-change-hero.jpg?v=1`
const title = 'SimGuard Explainer Video | SIM Change Alerts for Android'
const description =
  'Watch and share the SimGuard animated explainer. See how the Android app alerts you when a SIM card is removed or changed.'

export const metadata: Metadata = {
  title,
  description,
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
  name: 'SimGuard explainer video',
  description,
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
            Your browser does not support embedded video. Download it to watch.
          </video>
          <VideoActions />
          <p className="mt-4 text-xs leading-5 text-slate-500">
            This video is hosted by SimGuard and plays directly in your browser.
          </p>
        </div>
      </article>
    </main>
  )
}
