import type { Metadata } from 'next'
import Image from 'next/image'

export const metadata: Metadata = {
  title: 'SimGuard Android App',
  description: 'Download SimGuard for Android and follow setup instructions for SIM-change email alerts.',
}

const steps = [
  'Download the APK to your Android phone and open it from Downloads.',
  'If Android blocks installation, open Settings from the prompt and allow your browser or Files app to install unknown apps. Return to the APK and tap Install.',
  'Open SimGuard. Enter the trusted alert recipient and your own SMTP sender account settings.',
  'Tap Save & start monitoring. Grant Phone, Location, and notification permissions requested by Android.',
  'Tap Send test email and confirm it arrives before relying on SIM-change alerts.',
]

export default function SimGuardDownloadPage() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-12 text-slate-900 sm:py-16">
      <div className="mx-auto max-w-4xl">
        <section className="overflow-hidden rounded-3xl bg-[#0B1F3A] p-6 text-white shadow-2xl sm:p-10">
          <div className="grid items-center gap-8 md:grid-cols-[1fr_auto]">
            <div>
              <p className="mb-3 text-sm font-bold uppercase tracking-[0.2em] text-[#38D6C5]">Android download</p>
              <h1 className="text-4xl font-black tracking-tight sm:text-5xl">SimGuard</h1>
              <p className="mt-4 max-w-xl text-lg leading-8 text-slate-200">
                Get an email when SimGuard detects a change to the active SIM subscriptions on your phone.
              </p>
              <a
                href="/downloads/SimGuard.apk"
                download="SimGuard.apk"
                className="mt-7 inline-flex items-center justify-center gap-3 rounded-xl bg-[#38D6C5] px-6 py-4 font-extrabold text-[#0B1F3A] shadow-lg transition hover:bg-teal-300 focus:outline-none focus:ring-4 focus:ring-teal-200"
              >
                <span aria-hidden="true">⬇</span>
                Download SimGuard APK
              </a>
              <p className="mt-3 text-sm text-slate-300">Android 8.0 or later · APK install</p>
            </div>
            <Image
              src="/downloads/SimGuard-logo.svg"
              alt="SimGuard shield, SIM card, and checkmark logo"
              width={320}
              height={160}
              unoptimized
              className="mx-auto w-full max-w-xs rounded-2xl"
            />
          </div>
        </section>

        <section className="mt-8 rounded-3xl bg-white p-6 shadow-lg sm:p-9">
          <h2 className="text-2xl font-extrabold">Install and set up</h2>
          <ol className="mt-5 space-y-4">
            {steps.map((step, index) => (
              <li key={step} className="flex gap-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0B1F3A] text-sm font-bold text-white">
                  {index + 1}
                </span>
                <p className="pt-1 leading-7 text-slate-700">{step}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-6 rounded-3xl border border-amber-200 bg-amber-50 p-6 sm:p-8">
          <h2 className="text-xl font-extrabold text-amber-950">Before you install</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 leading-7 text-amber-950/90">
            <li>Install and use SimGuard only on a phone you own or with its owner’s permission.</li>
            <li>Each user must configure their own trusted recipient and SMTP sender credentials. Never share an email app password.</li>
            <li>Reports can include location and device details. Android or the carrier may hide the SIM phone number, ICCID, or IMEI; sideloading does not bypass those restrictions.</li>
            <li>The first setup records a SIM baseline without sending an alert. A test message is sent only when its button is tapped; detected SIM changes trigger automatic alerts.</li>
          </ul>
        </section>

        <p className="mt-6 text-center text-sm text-slate-500">
          Downloaded APKs can only be updated with a build signed by the same app signing key.
        </p>
      </div>
    </main>
  )
}
