import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@/config/site';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'ICFES Master',
    short_name: 'ICFES Master',
    description: 'Prepárate para el ICFES con simulacros, gamificación y ruta de aprendizaje guiada.',
    start_url: '/',
    display: 'standalone',
    background_color: '#F5FAFF',
    theme_color: '#0769C7',
    lang: 'es-CO',
    orientation: 'portrait-primary',
    icons: [
      {
        src: '/icon.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
    ],
    id: getSiteUrl(),
  };
}
