import { existsSync } from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { AppDownloadButton } from '@/features/home/components/AppDownloadButton';
import { mobileApp } from '@/content/mobileApp';
import { MobileAppSection } from '@/features/home/components/MobileAppSection';

vi.mock('@/features/home/hooks/useHomePrimaryCta', () => ({
  useHomePrimaryCta: () => ({
    isAuthenticated: false,
    isPrimaryBusy: false,
    handlePrimaryCta: async () => {},
    entryError: '',
  }),
}));

function parse(html: string): Document {
  return new DOMParser().parseFromString(html, 'text/html');
}

describe('MobileAppSection', () => {
  it('el APK es un archivo del sitio y Google Play aún no tiene URL', () => {
    expect(mobileApp.playStoreUrl).toBeUndefined();
    expect(mobileApp.apkUrl).toBe('/downloads/icfes-master.apk');
    expect(existsSync(path.join(process.cwd(), 'public', mobileApp.apkUrl!))).toBe(true);

    const doc = parse(renderToStaticMarkup(<MobileAppSection />));
    const apk = doc.querySelector('a[href="/downloads/icfes-master.apk"]');
    expect(apk).not.toBeNull();
    expect(apk?.hasAttribute('download')).toBe(true);
  });

  it('muestra Google Play como "Próximamente" y el APK como descarga', () => {
    const doc = parse(renderToStaticMarkup(<MobileAppSection />));

    expect(doc.querySelector('section#app')).not.toBeNull();
    const disabled = Array.from(doc.querySelectorAll('button[aria-disabled="true"]')).map(
      (button) => button.textContent ?? ''
    );
    expect(disabled.some((text) => text.includes('Google Play') && text.includes('Próximamente'))).toBe(true);
    expect(doc.querySelector('a[href="https://play.google.com"]')).toBeNull();
    expect(doc.querySelectorAll('a')).toHaveLength(1);
  });

  it('ofrece usar la app en el navegador', () => {
    const doc = parse(renderToStaticMarkup(<MobileAppSection />));
    const buttons = Array.from(doc.querySelectorAll('button')).map((button) => button.textContent ?? '');
    expect(buttons.some((text) => text.includes('Usar en el navegador'))).toBe(true);
  });

  it('un botón sin URL no es un enlace', () => {
    const doc = parse(
      renderToStaticMarkup(<AppDownloadButton label="Descargar APK" icon="arrow-down" variant="secondary" download />)
    );
    expect(doc.querySelector('a')).toBeNull();
    const button = doc.querySelector('button[aria-disabled="true"]');
    expect(button?.textContent).toContain('Próximamente');
  });

  it('la galería es una región enfocable con capturas con alt', () => {
    const doc = parse(renderToStaticMarkup(<MobileAppSection />));
    const region = doc.querySelector('[role="region"][tabindex="0"]');
    expect(region?.getAttribute('aria-label')).toBeTruthy();
    const images = Array.from(region?.querySelectorAll('img') ?? []);
    expect(images).toHaveLength(6);
    expect(images.every((img) => (img.getAttribute('alt') ?? '').length > 0)).toBe(true);
  });
});

describe('AppDownloadButton', () => {
  it('con URL es un enlace seguro; el APK lleva download', () => {
    const doc = parse(
      renderToStaticMarkup(
        <>
          <AppDownloadButton label="Google Play" icon="play" href="https://example.test/play" variant="primary" />
          <AppDownloadButton
            label="Descargar APK"
            icon="arrow-down"
            href="https://example.test/a.apk"
            variant="secondary"
            download
          />
        </>
      )
    );
    const [play, apk] = Array.from(doc.querySelectorAll('a'));
    expect(play.getAttribute('target')).toBe('_blank');
    expect(play.getAttribute('rel')).toBe('noopener noreferrer');
    expect(play.hasAttribute('download')).toBe(false);
    expect(apk.hasAttribute('download')).toBe(true);
    expect(doc.querySelector('button')).toBeNull();
  });
});
