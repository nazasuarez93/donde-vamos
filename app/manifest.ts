import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: '¿Dónde vamos?',
    short_name: '¿Dónde vamos?',
    description: 'Los lugares que queremos conocer y donde queremos comer.',
    start_url: '/',
    display: 'standalone',
    background_color: '#EFE3F7',
    theme_color: '#AF96CF',
    lang: 'es',
    icons: [
      { src: '/icons/app-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/app-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/app-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
