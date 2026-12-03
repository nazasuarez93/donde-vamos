import type { Metadata, Viewport } from 'next';
import './globals.css';
import RegisterSW from '@/components/RegisterSW';
import TecladoAbierto from '@/components/TecladoAbierto';
import PinPinReaccion from '@/components/PinPinReaccion';
import { THEME_BOOT } from '@/lib/theme';

const OG = { url: '/og.png?v=1', width: 1200, height: 630, alt: '¿Dónde vamos? — Pin Pin' };

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'https://donde-vamos-app.vercel.app'),
  openGraph: {
    type: 'website',
    siteName: '¿Dónde vamos?',
    locale: 'es_AR',
    title: '¿Dónde vamos?',
    description: 'Guardá los lugares que querés conocer y armá planes con tu grupo.',
    images: [OG],
  },
  twitter: { card: 'summary_large_image', images: [OG.url] },
  title: '¿Dónde vamos?',
  description: 'Los lugares que queremos conocer y donde queremos comer, en un solo lugar.',
  appleWebApp: { capable: true, title: '¿Dónde vamos?', statusBarStyle: 'default' },
  icons: { icon: '/icons/app-192.png?v=2', apple: '/icons/apple-touch-icon.png?v=2' },
};

export const viewport: Viewport = {
  themeColor: '#FFFFFF',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" data-theme="light" data-estilo="fresca" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&family=Quicksand:wght@500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        {children}
        <PinPinReaccion />
        <TecladoAbierto />
        <RegisterSW />
      </body>
    </html>
  );
}
