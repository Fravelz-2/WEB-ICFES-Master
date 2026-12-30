import type { Row } from './types';

/**
 * Un documento de Firestore no pasa de 1 MiB y la app guarda fotos de hasta 2 MB como texto.
 * Las grandes se reducen aquí, en el navegador, antes de guardarlas.
 */
const MAX_CHARS = 120_000;
const MAX_SIDE = 384;

async function shrink(dataUrl: string): Promise<string> {
  if (!dataUrl.startsWith('data:image/') || dataUrl.length <= MAX_CHARS) return dataUrl;
  const image = new Image();
  image.src = dataUrl;
  await image.decode().catch(() => {
    throw new Error('No se pudo leer la imagen');
  });
  const scale = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height);
  for (const quality of [0.85, 0.6, 0.4]) {
    const result = canvas.toDataURL('image/webp', quality);
    if (result.length <= MAX_CHARS) return result;
  }
  throw new Error('La imagen es demasiado grande');
}

export async function shrinkRowImages(row: Row): Promise<Row> {
  const next = { ...row };
  if (typeof next.profile_image === 'string') next.profile_image = await shrink(next.profile_image);
  if (Array.isArray(next.personal_logos)) {
    next.personal_logos = await Promise.all(
      (next.personal_logos as Row[]).map(async (logo) =>
        typeof logo.image === 'string' ? { ...logo, image: await shrink(logo.image) } : logo
      )
    );
  }
  return next;
}
