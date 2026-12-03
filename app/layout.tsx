import type { Metadata, Viewport } from 'next';
import './globals.css';
import RegisterSW from '@/components/RegisterSW';
import PinPinReaccion from '@/components/PinPinReaccion';
import { THEME_BOOT } from '@/lib/theme';

export const metadata: Metadata = {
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
        <RegisterSW />
      </body>
    </html>
  );
}
