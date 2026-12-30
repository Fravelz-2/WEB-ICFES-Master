import { describe, expect, it } from 'vitest';
import { shouldShowAppPromo } from './appPromo';

const DAY = 24 * 60 * 60 * 1000;
const now = 100 * DAY;
const apkUrl = '/downloads/app.apk';

describe('shouldShowAppPromo', () => {
  it('se muestra en la primera visita', () => {
    expect(shouldShowAppPromo(apkUrl, null, now)).toBe(true);
  });

  it('no vuelve a salir hasta siete días después de cerrarlo', () => {
    expect(shouldShowAppPromo(apkUrl, String(now - 6 * DAY), now)).toBe(false);
    expect(shouldShowAppPromo(apkUrl, String(now - 7 * DAY), now)).toBe(true);
  });

  it('ignora una fecha guardada que no es válida', () => {
    expect(shouldShowAppPromo(apkUrl, 'ayer', now)).toBe(true);
  });

  it('no sale si no hay APK para descargar', () => {
    expect(shouldShowAppPromo(undefined, null, now)).toBe(false);
  });
});
