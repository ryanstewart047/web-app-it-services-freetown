import { Metadata } from 'next'
import { FRP_MOBILE_SEO_KEYWORDS } from '@/lib/seo-keywords'

export const metadata: Metadata = {
  title: 'AI Troubleshooter - Diagnose Device Problems Instantly',
  description: 'Use our AI-powered troubleshooter to diagnose computer and mobile phone problems instantly. Get step-by-step repair guidance from BridgeTech IT Services.',
  keywords: [
    'troubleshoot phone',
    'diagnose computer problem',
    'AI troubleshooter',
    'device repair help',
    'tech support Freetown',
    ...FRP_MOBILE_SEO_KEYWORDS,
  ],
  openGraph: {
    title: 'AI-Powered Device Troubleshooter | BridgeTech IT Services',
    description: 'Diagnose your device problems instantly with our AI troubleshooter. Free step-by-step guidance.',
    type: 'website',
  },
}

export default function TroubleshootLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
