import type { Metadata } from 'next';

/** Matches `src/app/opengraph-image.jpg` + `opengraph-image.alt.txt`. */
const OG_IMAGE = {
  url: '/opengraph-image.jpg',
  width: 1200,
  height: 675,
  alt: 'ICFES Master. Aprende desde cero. Un aula ilustrada con libros, fórmulas y el personaje de birrete naranja.',
} as const;

export const ogImageOpenGraph = { images: [OG_IMAGE] } satisfies Metadata['openGraph'];

export const ogImageTwitter = {
  card: 'summary_large_image' as const,
  images: [OG_IMAGE.url],
} satisfies Metadata['twitter'];

/** Last content refresh for structured data (ISO date). */
export const CONTENT_LAST_UPDATED = '2026-06-12';
