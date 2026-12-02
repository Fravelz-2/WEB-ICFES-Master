import type { StaticImageData } from 'next/image';

import banner from './brand/banner.webp';
import brandMark from './brand/brand-mark.webp';

export const BRAND_IMAGES = {
  banner,
  brandMark,
} as const satisfies Record<string, StaticImageData>;
