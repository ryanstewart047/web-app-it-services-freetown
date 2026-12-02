import { Metadata } from 'next'
import './blog-fonts.css'

export const metadata: Metadata = {
  title: 'BridgeTech Tech News Channel - Sierra Leone Tech News & IT Briefings',
  description:
    "Watch and read the latest Sierra Leone technology news, telecom updates, cybersecurity alerts, and practical IT insights on BridgeTech's official Tech News Channel.",
  keywords: [
    'Sierra Leone tech news channel',
    'tech news Freetown',
    'Sierra Leone tech news',
    'cybersecurity alerts Sierra Leone',
    'IT insights Freetown',
    'tech blog Freetown',
  ],
  alternates: {
    canonical: 'https://www.itservicesfreetown.com/blog',
    types: {
      'application/rss+xml': 'https://www.itservicesfreetown.com/rss.xml',
    },
  },
  openGraph: {
    title: 'BridgeTech Tech News Channel - Sierra Leone Technology News & IT Briefings',
    description:
      "Sierra Leone's official Tech News Channel delivering breaking technology updates, telecom news, cybersecurity briefings, and hardware insights from Freetown.",
    url: 'https://www.itservicesfreetown.com/blog',
    type: 'website',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-snippet': -1,
      'max-image-preview': 'large',
      'max-video-preview': -1,
    },
  },
}

export default function BlogLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
