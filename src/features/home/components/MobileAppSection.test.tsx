import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AppDownloadButton } from '@/features/home/components/AppDownloadButton';
import { MobileAppSection } from '@/features/home/components/MobileAppSection';

function parse(html: string): Document {
  return new DOMParser().parseFromString(html, 'text/html');
}

describe('MobileAppSection', () => {
  it('muestra los dos botones de descarga y, sin URL, no son enlaces', () => {
    const doc = parse(renderToStaticMarkup(<MobileAppSection />));

    expect(doc.querySelector('section#app')).not.toBeNull();
    expect(doc.querySelector('a')).toBeNull();

    const buttons = Array.from(doc.querySelectorAll('button[aria-disabled="true"]'));
    const labels = buttons.map((button) => button.textContent ?? '');
    expect(labels.some((text) => text.includes('Google Play') && text.includes('Próximamente'))).toBe(true);
    expect(labels.some((text) => text.includes('Descargar APK') && text.includes('Próximamente'))).toBe(true);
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
