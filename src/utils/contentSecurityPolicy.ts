import { emulatorsEnabled, getFirebasePublicConfig, isFirebaseBackend } from '@/backend/firebase/config';

const isProd = process.env.NODE_ENV === 'production';

const VERCEL_ANALYTICS_SCRIPT = 'https://va.vercel-scripts.com';

const SUPABASE_SOURCES = { connect: 'https://*.supabase.co wss://*.supabase.co', script: '', frame: '' };

/** Google abre su ventana desde `apis.google.com` y un iframe del dominio de Auth. Los emuladores, solo en desarrollo. */
function firebaseSources() {
  const emulators = !isProd && emulatorsEnabled();
  const authDomain = getFirebasePublicConfig()?.authDomain;
  return {
    connect: [
      'https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com',
      emulators ? ' http://127.0.0.1:9099 http://127.0.0.1:8080' : '',
    ].join(''),
    script: ' https://apis.google.com',
    frame: [authDomain ? `https://${authDomain}` : '', emulators ? 'http://127.0.0.1:9099' : '']
      .filter(Boolean)
      .join(' '),
  };
}

function buildCspDirectives(nonce: string, frameAncestors: "'none'" | "'self'"): string {
  const sources = isFirebaseBackend() ? firebaseSources() : SUPABASE_SOURCES;
  const scriptSrc = isProd
    ? `script-src 'self' 'nonce-${nonce}' ${VERCEL_ANALYTICS_SCRIPT}${sources.script}`
    : `script-src 'self' 'unsafe-inline' 'unsafe-eval'${sources.script}`;

  return [
    "default-src 'self'",
    scriptSrc,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    `connect-src 'self' ${sources.connect} https://api.openai.com https://vitals.vercel-insights.com`,
    ...(sources.frame ? [`frame-src 'self' ${sources.frame}`] : []),
    `frame-ancestors ${frameAncestors}`,
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');
}

function buildContentSecurityPolicy(nonce: string): string {
  return buildCspDirectives(nonce, "'none'");
}

function buildEmbeddableContentSecurityPolicy(nonce: string): string {
  return buildCspDirectives(nonce, "'self'");
}

function applyCommonSecurityHeaders(response: Response): void {
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

  if (isProd) {
    response.headers.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
  }
}

export function applySecurityHeaders(response: Response, nonce: string): void {
  response.headers.set('Content-Security-Policy', buildContentSecurityPolicy(nonce));
  response.headers.set('X-Frame-Options', 'DENY');
  applyCommonSecurityHeaders(response);
}

/** PDFs servidos por la API deben poder mostrarse en iframes del mismo origen. */
export function applyEmbeddableSecurityHeaders(response: Response, nonce: string): void {
  response.headers.set('Content-Security-Policy', buildEmbeddableContentSecurityPolicy(nonce));
  response.headers.set('X-Frame-Options', 'SAMEORIGIN');
  applyCommonSecurityHeaders(response);
}

export function isEmbeddableAssetPath(pathname: string): boolean {
  return pathname.startsWith('/api/r2/infographic/');
}
