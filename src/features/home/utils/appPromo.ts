export const APP_PROMO_STORAGE_KEY = 'icfes-master:app-promo-closed-at';

const REPEAT_AFTER_MS = 7 * 24 * 60 * 60 * 1000;

/** El modal de la app sale si hay APK y no se cerró en los últimos siete días. */
export function shouldShowAppPromo(apkUrl: string | undefined, closedAt: string | null, now: number): boolean {
  if (!apkUrl) return false;

  const closed = Number(closedAt);
  return !closed || now - closed >= REPEAT_AFTER_MS;
}
