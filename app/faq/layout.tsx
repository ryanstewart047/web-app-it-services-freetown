import { Metadata } from 'next'
import { FRP_MOBILE_SEO_KEYWORDS } from '@/lib/seo-keywords'

export const metadata: Metadata = {
  title: 'FAQ - Frequently Asked Questions',
  description: 'Find answers to common questions about our computer and mobile repair services, pricing, warranty, turnaround times, and more at BridgeTech IT Services.',
  keywords: [
    'repair FAQ',
    'IT services questions',
    'repair pricing Freetown',
    'warranty policy',
    'repair turnaround time',
    ...FRP_MOBILE_SEO_KEYWORDS,
  ],
  openGraph: {
    title: 'Frequently Asked Questions | BridgeTech IT Services',
    description: 'Get answers about our repair services, pricing, warranty, and turnaround times.',
    type: 'website',
  },
}

export default function FAQLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
