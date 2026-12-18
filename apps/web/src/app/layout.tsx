import type { Metadata, Viewport } from 'next';
import './globals.css';
import { MotionProvider } from '@/components/motion/MotionPrimitives';
import { COMPANY_DEFAULTS } from '@gknit/shared';
import { getSafeSiteUrl } from '@/lib/site-url';

const siteUrl = getSafeSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'GKNIT — Global Knowledge Network Info Technologies',
    template: '%s | GKNIT',
  },
  description:
    'Intelligent automation, digital experiences, WhatsApp Business API, cloud telephony, and CRM solutions engineered by Global Knowledge Network Info Technologies (GKNIT).',
  applicationName: 'GKNIT',
  keywords: [
    'GKNIT',
    'Global Knowledge Network Info Technologies',
    'WhatsApp Business API',
    'WhatsApp Automation',
    'Cloud Telephony',
    'CCaaS',
    'IVR',
    'SIP Trunk Infrastructure',
    'LeadMithra CRM',
    'Web Development Dharmapuri',
    'Tamil Nadu Technology Company',
  ],
  authors: [{ name: COMPANY_DEFAULTS.legalName, url: siteUrl }],
  creator: COMPANY_DEFAULTS.legalName,
  publisher: COMPANY_DEFAULTS.legalName,
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: siteUrl,
    siteName: 'GKNIT',
    title: 'GKNIT — Technology. Reimagined for Business.',
    description:
      'Intelligent automation, digital experiences, cloud communication, and CRM systems engineered for modern businesses.',
    images: [
      {
        url: '/images/v2027-hero-flagship.jpg',
        width: 1408,
        height: 768,
        alt: 'GKNIT — Global Knowledge Network Info Technologies',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'GKNIT — Technology. Reimagined for Business.',
    description:
      'Intelligent automation, digital experiences and connected solutions from Global Knowledge Network Info Technologies.',
    images: ['/images/v2027-hero-flagship.jpg'],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: '#000048',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
        />
      </head>
      <body className="font-sans antialiased bg-white text-[#1d1d1f]">
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{if('scrollRestoration' in history){history.scrollRestoration='manual';}var p=window.location.pathname;var isAutoReload=sessionStorage.getItem('gknit_auto_reload')==='1';if(isAutoReload){return;}var nav=performance.getEntriesByType&&performance.getEntriesByType('navigation')[0];var isReload=(nav&&nav.type==='reload')||(performance.navigation&&performance.navigation.type===1);if(isReload){if(p.indexOf('/admin')!==0&&(p!=='/'||window.location.hash||window.location.search)){window.location.replace('/');return;}window.scrollTo(0,0);}}catch(e){}})();`,
          }}
        />
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
