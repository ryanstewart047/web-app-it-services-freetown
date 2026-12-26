import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getSurpriseReveal } from '@/lib/surprise-reveal-storage';
import CertificateClient from './CertificateClient';

interface CertificatePageProps {
  params: { code: string };
}

function getBaseUrl() {
  if (process.env.NEXT_PUBLIC_APP_URL) return process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, '');
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL.replace(/\/$/, '')}`;
  return 'https://www.itservicesfreetown.com';
}

export async function generateMetadata({ params }: CertificatePageProps): Promise<Metadata> {
  const reveal = await getSurpriseReveal(params.code);
  if (!reveal) return { title: 'Certificate Not Found' };

  const presenterSnippet = reveal.presenterName ? ` by ${reveal.presenterName}` : '';
  return {
    title: `Official Certificate: ${reveal.recipientName}${presenterSnippet} | BridgeTec Surprise Studio`,
    description: `Official Certificate of Recognition presented to ${reveal.recipientName} for ${reveal.achievement}. Powered by BridgeTec Surprise Studio.`,
    robots: { index: false, follow: false },
  };
}

export default async function CertificatePage({ params }: CertificatePageProps) {
  const reveal = await getSurpriseReveal(params.code);
  if (!reveal) notFound();

  const baseUrl = getBaseUrl();
  const shareUrl = `${baseUrl}/surprise/${reveal.code}`;
  const certificateUrl = `${baseUrl}/surprise/${reveal.code}/certificate`;

  const { customerEmail: _ce, customerPhone: _cp, ...safeReveal } = reveal;

  return <CertificateClient reveal={safeReveal} shareUrl={shareUrl} certificateUrl={certificateUrl} />;
}
