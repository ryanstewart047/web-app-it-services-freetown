import type { Metadata } from 'next';
import Link from 'next/link';
import PageBanner from '@/components/PageBanner';
import { ShieldCheck, AlertTriangle, CheckCircle2, FileCheck2, ArrowRight, Wrench } from 'lucide-react';
import { FRP_MOBILE_SEO_KEYWORDS } from '@/lib/seo-keywords';

const pageTitle = 'Android Factory Reset Protection (FRP): Safe Owner Recovery Guide';
const pageDescription =
  'Locked out of an Android phone after a factory reset? Learn how Google FRP works, why unverified APK or PC download tools risk malware, official account recovery steps, and verified service options in Freetown.';

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  keywords: [
    'Android Factory Reset Protection guide',
    'verify your account Android after reset',
    'Google account recovery Android phone',
    'verified phone unlock Freetown',
    ...FRP_MOBILE_SEO_KEYWORDS,
  ],
  alternates: {
    canonical: 'https://www.itservicesfreetown.com/android-frp-recovery',
  },
  openGraph: {
    title: pageTitle,
    description: pageDescription,
    url: 'https://www.itservicesfreetown.com/android-frp-recovery',
    type: 'article',
    siteName: 'BridgeTech IT Services',
  },
};

const faqs = [
  {
    question: 'Why is my Android phone asking for a previous Google account after a reset?',
    answer:
      'That screen is Google Factory Reset Protection (FRP). Android activates it automatically whenever a screen lock and Google account are set, then the phone is wiped from Recovery Mode instead of the Settings app.',
  },
  {
    question: 'What is the safest free way to unlock my own FRP-locked Android phone?',
    answer:
      'Sign in with the Google email and password previously synced on the phone. If you forgot the password, reset it at accounts.google.com/signin/recovery on another device—note that Google enforces a 24-to-72 hour security wait before a newly changed password works on an FRP screen.',
  },
  {
    question: 'Are third-party "free FRP APK" or cracked PC unlock tools safe?',
    answer:
      'No. Unofficial APKs, patched Windows executables, and random download blogs frequently bundle info-stealers, adware, or corrupted firmware that can steal mobile-money/banking sessions or permanently brick your motherboard.',
  },
  {
    question: 'Can BridgeTech IT Services help if I still cannot sign back into my device?',
    answer:
      'Yes, for legitimate device owners only. Bring the phone along with valid proof of ownership (original purchase receipt, box with matching IMEI, or verified ID) to our Freetown workshop for official software diagnostics and authorized account/carrier recovery.',
  },
];

export default function AndroidFrpRecoveryPage() {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };

  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-50 to-white text-slate-900">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema).replace(/</g, '\\u003c') }}
      />

      <PageBanner
        title="Android FRP & Account Recovery Guide"
        subtitle="Safe, owner-verified steps to recover an Android phone locked by Google Factory Reset Protection—without risking malware or board damage."
        icon="fas fa-shield-halved"
      />

      <article className="max-w-5xl mx-auto px-4 py-12 space-y-10">
        {/* Summary & Policy Commitment */}
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 sm:p-8 shadow-xs">
          <div className="flex items-start gap-4">
            <div className="rounded-xl bg-emerald-100 p-3 text-emerald-800 shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <span className="inline-block text-xs font-bold uppercase tracking-wider text-emerald-800">
                Owner-Verified &amp; Safe Recovery
              </span>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900">
                What Google Factory Reset Protection (FRP) Does
              </h2>
              <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                Factory Reset Protection is a built-in Android security lock on Samsung, Tecno, Infinix, itel, Xiaomi,
                and Google Pixel smartphones. It protects your personal data if a phone is lost or wiped without using{' '}
                <strong>Settings → System → Reset options</strong>. BridgeTech IT Services only supports legitimate
                owner recovery and verified proof-of-ownership servicing.
              </p>
            </div>
          </div>
        </section>

        {/* Official Free Owner Steps */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs space-y-5">
          <h2 className="text-xl sm:text-2xl font-black text-slate-900">
            Official Free Steps to Regain Access (Owner Checklist)
          </h2>
          <ol className="space-y-4 text-sm sm:text-base text-slate-700">
            <li className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <strong className="text-slate-900">1. Connect to reliable Wi-Fi:</strong> Join a stable network during
                setup so Android can verify your Google credentials with Google servers.
              </div>
            </li>
            <li className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <strong className="text-slate-900">2. Try your previous PIN/Pattern option:</strong> Many Android
                phones show &ldquo;Use my PIN instead&rdquo; or &ldquo;Use my Google account instead&rdquo;. Entering the
                screen lock used right before the reset often unlocks the device immediately.
              </div>
            </li>
            <li className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <strong className="text-slate-900">3. Recover your Google password safely:</strong> Visit{' '}
                <code className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-900">accounts.google.com/signin/recovery</code>{' '}
                from a trusted browser, verify your recovery SMS/email, and wait <strong>24 to 72 hours</strong> if
                you changed the password recently before retrying on the phone.
              </div>
            </li>
          </ol>
        </section>

        {/* Malware & Brick Warning */}
        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-6 sm:p-8 shadow-xs space-y-3">
          <div className="flex items-center gap-2.5 text-amber-900">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <h2 className="text-lg sm:text-xl font-black">
              Why You Should Avoid Random APK Downloads &amp; Cracked PC Tools
            </h2>
          </div>
          <p className="text-sm sm:text-base text-amber-950 leading-relaxed">
            Websites and file-sharing blogs offering unofficial &ldquo;free unlock APKs&rdquo; or cracked flashing
            loaders commonly inject spyware that captures banking credentials, Orange/Afrimoney OTPs, or WhatsApp
            sessions—and wrong preloader files can permanently dead-boot MediaTek and Qualcomm phones. Always rely on
            official Google/manufacturer recovery or an authorized repair bench.
          </p>
        </section>

        {/* Workshop Verification Requirements */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs space-y-4">
          <div className="flex items-center gap-2.5 text-slate-900">
            <FileCheck2 className="w-5 h-5 text-blue-700 shrink-0" />
            <h2 className="text-xl font-black">What to Bring for In-Shop Service in Freetown</h2>
          </div>
          <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
            If you purchased a device legitimately and lost access to the recovery email or need authorized firmware/carrier
            diagnostics, our technicians require proof of ownership before any software servicing:
          </p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-slate-800">
            <li className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 font-medium">
              • Original store receipt or invoice showing IMEI/serial number
            </li>
            <li className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 font-medium">
              • Original manufacturer box with matching IMEI barcode label
            </li>
            <li className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 font-medium">
              • Government-issued photo ID matching service intake record
            </li>
            <li className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 font-medium">
              • Company authorization letter (for corporate/NGO phones)
            </li>
          </ul>
        </section>

        {/* FAQ Section */}
        <section className="space-y-4">
          <h2 className="text-xl sm:text-2xl font-black text-slate-900">Frequently Asked Questions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {faqs.map((faq) => (
              <div key={faq.question} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-2">
                <h3 className="text-sm sm:text-base font-bold text-slate-900">{faq.question}</h3>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">{faq.answer}</p>
              </div>
            ))}
          </div>
        </section>

        {/* CTA Footer */}
        <section className="rounded-2xl bg-[#040e40] text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <h2 className="text-xl font-black">Need Legitimate Phone Software Diagnostics?</h2>
            <p className="text-sm text-blue-100">
              Check estimated service ranges or book a same-day technician inspection in Freetown.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href="/repair-cost-checker-freetown"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[#040e40] hover:bg-slate-100 transition-colors"
            >
              <Wrench className="w-4 h-4" />
              Check Repair Costs
            </Link>
            <Link
              href="/book-appointment"
              className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-red-700 transition-colors"
            >
              Book Inspection
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>
      </article>
    </main>
  );
}
