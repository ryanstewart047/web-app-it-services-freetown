import type { Metadata } from 'next'
import Image from 'next/image'
import DownloadCount from './DownloadCount'
import ReleaseDownloadButton from './ReleaseDownloadButton'
import VideoActions from './VideoActions'
import { latestSimGuardRelease, simGuardReleases } from './releases'
import { SIMGUARD_APK_SEO_KEYWORDS } from '@/lib/seo-keywords'
import { ArrowLeftRight, Check, Info, Mail, MailCheck, Send, ShieldCheck, Smartphone } from 'lucide-react'

const siteUrl = 'https://www.itservicesfreetown.com'
const pageUrl = `${siteUrl}/simguard`
const shareImageUrl = `${pageUrl}/opengraph-image?v=2`
const pageTitle = 'SimGuard APK Download — SIM Card Change Alert App for Android'
const pageDescription =
  'Download SimGuard APK (v0.3.0) for Android 8.0+. Get instant email alerts when Android detects a SIM card removal, SIM swap, or subscription change, with optional location fix details.'

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  keywords: [...SIMGUARD_APK_SEO_KEYWORDS],
  alternates: {
    canonical: pageUrl,
  },
  openGraph: {
    type: 'website',
    url: pageUrl,
    title: pageTitle,
    description: pageDescription,
    siteName: 'BridgeTech IT Services',
    images: [
      {
        url: shareImageUrl,
        width: 1200,
        height: 630,
        alt: 'SimGuard APK Android SIM card change alert app',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: pageTitle,
    description: pageDescription,
    images: [shareImageUrl],
  },
}

const steps = [
  {
    number: '01',
    title: 'Set your SIM baseline',
    description:
      'Install SimGuard and save the SIM subscriptions currently active on your phone. The first baseline is recorded without sending an alert.',
    icon: Smartphone,
  },
  {
    number: '02',
    title: 'Detect a subscription change',
    description:
      'If Android reports a different active SIM subscription, SimGuard compares it with the saved baseline.',
    icon: ArrowLeftRight,
  },
  {
    number: '03',
    title: 'Receive an email alert',
    description:
      'SimGuard sends a report to your verified trusted email. Sender credentials stay on the website server and are not stored in the APK.',
    icon: Mail,
  },
]

const features = [
  {
    title: 'SIM change notifications',
    description: 'Receive an email when the active SIM subscription information changes.',
    icon: ShieldCheck,
  },
  {
    title: 'Test email on demand',
    description: 'Use the test button to confirm email delivery to your verified trusted inbox.',
    icon: Send,
  },
  {
    title: 'Private email delivery',
    description: 'Sender credentials stay on the website server and are never stored in the app.',
    icon: MailCheck,
  },
]

const softwareApplicationJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'SimGuard',
  alternateName: ['SimGuard APK', 'SimGuard SIM Change Alert App'],
  applicationCategory: 'SecurityApplication',
  operatingSystem: 'Android 8.0 and later',
  softwareVersion: latestSimGuardRelease.version,
  datePublished: '2026-12-09',
  fileFormat: 'application/vnd.android.package-archive',
  fileSize: '3.7MB',
  keywords: SIMGUARD_APK_SEO_KEYWORDS.join(', '),
  description: pageDescription,
  url: pageUrl,
  downloadUrl: `${siteUrl}/api/simguard/download`,
  installUrl: pageUrl,
  image: `${siteUrl}/downloads/SimGuard-logo.svg`,
  publisher: {
    '@type': 'Organization',
    name: 'BridgeTech IT Services',
    url: siteUrl,
  },
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
  },
  featureList: [
    'Email alerts for active SIM card removal or subscription changes',
    'Manual test email verification',
    'Optional location fix with reported accuracy and capture time',
    'Google Find Hub link for owner-controlled device security',
    'Direct Android APK installation guide',
  ],
}

const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Can SimGuard email me when a SIM card is removed or replaced?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'After setup, SimGuard compares Android’s reported active SIM subscriptions with your saved baseline. When Android reports a change, it queues an email alert. Device and Android restrictions can affect which changes are reported.',
      },
    },
    {
      '@type': 'Question',
      name: 'Does a SIM change alert wait for GPS?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. SimGuard sends the SIM-change report without waiting for a fresh location fix. If location sharing is enabled, the report can include an available recent location; network availability and Android background scheduling can still affect email delivery time.',
      },
    },
    {
      '@type': 'Question',
      name: 'Will SimGuard work with every SIM card or phone?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'SimGuard requires Android 8.0 or later and the phone’s SIM and permission APIs. Carrier and device software may limit SIM details or notifications. It is designed for a phone you own or have permission to monitor.',
      },
    },
  ],
}

export default function SimGuardDownloadPage() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#f5f7fb] text-slate-900">
      <section className="relative isolate bg-[#071a34] text-white">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_80%_15%,rgba(56,214,197,0.2),transparent_35%),radial-gradient(ellipse_at_5%_90%,rgba(38,87,151,0.28),transparent_40%)]" />
        <div className="mx-auto max-w-7xl px-5 pb-16 pt-12 sm:px-8 sm:pb-20 lg:px-10 lg:pt-14">

          <div className="grid items-center gap-12 lg:grid-cols-[1.08fr_0.92fr] lg:gap-16">
            <div className="max-w-2xl">
              <h1 className="text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
                SimGuard: Get an Email When Your SIM Card Changes
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-8 text-slate-300 sm:text-xl">
                SimGuard is an Android SIM card change alert app. It checks for SIM removal or subscription changes Android reports and queues an email alert without waiting for a new GPS fix. Email delivery still depends on Android scheduling and an available network connection.
              </p>

              <div className="mt-8">
                <DownloadCount />
              </div>
              <p className="mt-4 text-sm text-slate-400">
                For Android 8.0 and later <span className="px-2 text-slate-600">·</span> Direct APK install
              </p>
              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm text-slate-300">
                <span className="inline-flex items-center gap-2"><Check className="h-4 w-4 text-teal-300" aria-hidden="true" /> Test email only when requested</span>
                <span className="inline-flex items-center gap-2"><Check className="h-4 w-4 text-teal-300" aria-hidden="true" /> Your email account, your settings</span>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-[520px]">
              <div className="absolute -inset-5 rounded-[2.5rem] bg-teal-300/10 blur-2xl" />
              <div className="relative rounded-[2rem] border border-white/10 bg-white/[0.07] p-5 shadow-2xl backdrop-blur sm:p-7">
                <div className="mb-5 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-200">Illustrative app preview</p>
                    <p className="mt-1 text-sm text-slate-300">SIM status overview</p>
                  </div>
                  <span className="rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1 text-xs font-semibold text-emerald-200">Monitoring</span>
                </div>
                <div className="rounded-[1.5rem] bg-[#f8fafc] p-5 text-slate-900 sm:p-6">
                  <div className="flex items-center gap-4 border-b border-slate-200 pb-5">
                    <Image
                      src="/downloads/SimGuard-logo.svg"
                      alt="SimGuard shield and SIM card logo"
                      width={84}
                      height={56}
                      unoptimized
                      className="h-14 w-[84px] rounded-xl object-contain"
                    />
                    <div>
                      <p className="text-lg font-bold">SimGuard</p>
                      <p className="text-sm text-slate-500">Device protection status</p>
                    </div>
                    <span className="ml-auto flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                      <Check className="h-5 w-5" aria-hidden="true" />
                    </span>
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-slate-200 bg-white p-4">
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">SIM baseline</p>
                      <p className="mt-2 flex items-center gap-2 font-semibold">
                        <span className="h-2 w-2 rounded-full bg-emerald-500" /> Saved
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-4">
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Email alerts</p>
                      <p className="mt-2 flex items-center gap-2 font-semibold">
                        <Mail className="h-4 w-4 text-blue-600" aria-hidden="true" /> Configured
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 rounded-xl border border-teal-100 bg-teal-50 p-4">
                    <p className="text-sm font-semibold text-teal-950">Ready to send a test?</p>
                    <p className="mt-1 text-sm leading-6 text-teal-900/80">Send a test email whenever you choose to verify delivery.</p>
                  </div>
                </div>
                <p className="mt-4 text-center text-xs leading-5 text-slate-400">
                  Interface preview for illustration. Available SIM details vary by Android version and carrier.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:px-10 lg:py-20">
        <div className="max-w-2xl">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-teal-700">How it works</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">A simple three-step setup</h2>
          <p className="mt-4 leading-7 text-slate-600">Set a baseline, let Android report subscription changes, and receive an email when SimGuard detects one.</p>
        </div>

        <div className="mt-9 grid gap-5 md:grid-cols-3">
          {steps.map((step) => {
            const StepIcon = step.icon
            return (
              <article key={step.number} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold tracking-[0.15em] text-teal-700">{step.number}</span>
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                    <StepIcon className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                  </span>
                </div>
                <h3 className="mt-5 text-lg font-bold">{step.title}</h3>
                <p className="mt-2 leading-7 text-slate-600">{step.description}</p>
              </article>
            )
          })}
        </div>
      </section>

      <section aria-labelledby="simguard-gallery-heading" className="bg-[#eef3f8]">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:px-10 lg:py-20">
          <div className="max-w-2xl">
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-teal-700">See it in action</p>
            <h2 id="simguard-gallery-heading" className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              From SIM change to email alert
            </h2>
            <p className="mt-4 leading-7 text-slate-600">
              These illustrations show how SimGuard reports a subscription change and delivers an alert to your trusted inbox.
            </p>
          </div>
          <div className="mt-9 grid gap-6 lg:grid-cols-2">
            <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <Image
                src="/downloads/simguard-sim-change-hero.jpg"
                alt="Illustration of a phone displaying a SimGuard SIM change alert"
                width={1376}
                height={768}
                className="aspect-video w-full object-cover"
                sizes="(min-width: 1024px) 50vw, 100vw"
              />
              <div className="p-5">
                <h3 className="font-bold text-slate-900">SIM change detected</h3>
                <p className="mt-1 text-sm leading-6 text-slate-600">SimGuard compares the current SIM subscription with the saved baseline.</p>
              </div>
            </article>
            <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <Image
                src="/downloads/simguard-email-alert.jpg"
                alt="Illustration of a SimGuard security alert arriving by email"
                width={1376}
                height={768}
                className="aspect-video w-full object-cover"
                sizes="(min-width: 1024px) 50vw, 100vw"
              />
              <div className="p-5">
                <h3 className="font-bold text-slate-900">Email sent to your trusted inbox</h3>
                <p className="mt-1 text-sm leading-6 text-slate-600">The alert includes the device report and, if enabled, a location fix with its accuracy and capture time.</p>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section aria-labelledby="simguard-video-heading" className="border-y border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-16 sm:px-8 lg:grid-cols-[0.75fr_1.25fr] lg:items-center lg:px-10 lg:py-20">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-teal-700">SimGuard explainer</p>
            <h2 id="simguard-video-heading" className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              See how SIM change alerts work.
            </h2>
            <p className="mt-4 leading-7 text-slate-600">
              Watch the short animated overview, share its preview page, or open the video directly on your device.
            </p>
            <VideoActions showPreviewLink />
          </div>
          <video
            className="aspect-video w-full rounded-2xl bg-slate-950 shadow-lg"
            controls
            playsInline
            preload="metadata"
            aria-label="SimGuard animated explainer video"
          >
            <source src="/downloads/simguard-explainer.mp4" type="video/mp4" />
            Your browser does not support embedded video. Use the download link to watch it.
          </video>
        </div>
      </section>

      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[0.8fr_1.2fr] lg:px-10 lg:py-20">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-teal-700">Built for clarity</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Control what SimGuard sends.</h2>
            <p className="mt-4 leading-7 text-slate-600">
              Confirm your email setup with a test message, then keep SIM change alerts directed to an inbox you trust.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {features.map((feature) => {
              const FeatureIcon = feature.icon
              return (
                <article key={feature.title} className="rounded-2xl bg-[#f5f7fb] p-5">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0b1f3a] text-teal-200">
                    <FeatureIcon className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 font-bold">{feature.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{feature.description}</p>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:px-10 lg:py-20">
        <div className="grid gap-10 lg:grid-cols-[0.75fr_1.25fr]">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-teal-700">Get started</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Install SimGuard on Android</h2>
            <p className="mt-4 leading-7 text-slate-600">
              Download the APK on your Android phone and follow Android’s installation prompt.
            </p>
          </div>
          <ol className="space-y-4">
            {[
              'Download the APK and open it from your Downloads folder.',
              'If prompted, allow your browser or Files app to install unknown apps, then return to the installer.',
              'Open SimGuard, enter your trusted recipient email, and tap Send verification code.',
              'Enter the emailed code, verify your address, grant Android permissions, then tap Send test email.',
            ].map((step, index) => (
              <li key={step} className="flex gap-4 rounded-xl border border-slate-200 bg-white p-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0b1f3a] text-sm font-bold text-white">{index + 1}</span>
                <p className="leading-7 text-slate-700">{step}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:px-10">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-teal-700">Downloads</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">SimGuard APK releases</h2>
          <p className="mt-4 max-w-2xl leading-7 text-slate-600">
            Choose the latest version or download an earlier release. Older APKs remain available here.
          </p>
          <div className="mt-8 overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full min-w-[680px] border-collapse text-left">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" className="px-5 py-4 font-semibold">Release</th>
                  <th scope="col" className="px-5 py-4 font-semibold">Date</th>
                  <th scope="col" className="px-5 py-4 font-semibold">What’s included</th>
                  <th scope="col" className="px-5 py-4 font-semibold">APK</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {simGuardReleases.map((release, index) => {
                  const isLatest = index === 0
                  return (
                    <tr key={release.id} className={isLatest ? 'bg-teal-50/60' : 'bg-white'}>
                      <th scope="row" className="px-5 py-5 font-semibold text-slate-900">
                        <div>
                          <span>Version {release.version}</span>
                          {isLatest && (
                            <span className="ml-2 inline-flex rounded-full bg-teal-100 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-teal-800">
                              Latest
                            </span>
                          )}
                        </div>
                        <p className="mt-1 font-mono text-xs font-normal text-slate-500">{release.filename}</p>
                      </th>
                      <td className="px-5 py-5 text-sm text-slate-600">{release.releasedAt}</td>
                      <td className="max-w-md px-5 py-5 text-sm leading-6 text-slate-600">{release.notes}</td>
                      <td className="px-5 py-5">
                        <ReleaseDownloadButton releaseId={release.id} latest={isLatest} />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section aria-labelledby="simguard-faq-heading" className="mx-auto max-w-4xl px-5 py-16 sm:px-8 lg:py-20">
        <p className="text-sm font-bold uppercase tracking-[0.16em] text-teal-700">SIM change alert app FAQ</p>
        <h2 id="simguard-faq-heading" className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Questions about SIM card change alerts</h2>
        <div className="mt-8 divide-y divide-slate-200">
          <article className="py-5">
            <h3 className="font-bold">Can SimGuard email me when a SIM card is removed or replaced?</h3>
            <p className="mt-2 leading-7 text-slate-600">After setup, SimGuard compares Android’s reported active SIM subscriptions with your saved baseline. When Android reports a change, it queues an email alert. Device and Android restrictions can affect which changes are reported.</p>
          </article>
          <article className="py-5">
            <h3 className="font-bold">Does a SIM change alert wait for GPS?</h3>
            <p className="mt-2 leading-7 text-slate-600">No. SimGuard sends the SIM-change report without waiting for a fresh location fix. If location sharing is enabled, the report can include an available recent location; network availability and Android background scheduling can still affect email delivery time.</p>
          </article>
          <article className="py-5">
            <h3 className="font-bold">Will SimGuard work with every SIM card or phone?</h3>
            <p className="mt-2 leading-7 text-slate-600">SimGuard requires Android 8.0 or later and the phone’s SIM and permission APIs. Carrier and device software may limit SIM details or notifications. It is designed for a phone you own or have permission to monitor.</p>
          </article>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-16 sm:px-8 lg:px-10">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
              <Info className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-amber-950">Android and carrier limits</h2>
              <p className="mt-2 max-w-4xl leading-7 text-amber-950/85">
                Android and mobile carriers may restrict access to a SIM phone number, ICCID, or IMEI. SimGuard can only report information the device makes available; installing the APK does not bypass those restrictions. Use it only on a phone you own or with the owner’s permission.
              </p>
            </div>
          </div>
        </div>
      </section>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareApplicationJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
    </main>
  )
}
