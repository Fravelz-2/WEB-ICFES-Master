import { hasServerCredential } from './config';
import { SESSION_COOKIE, SESSION_HINT_COOKIE } from './sessionCookies';
import { verifyIdToken } from './token';

const MAX_AGE_SECONDS = 14 * 24 * 60 * 60;

function reply(body: object, status: number, cookies: string[] = []): Response {
  const headers = new Headers({ 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  for (const cookie of cookies) headers.append('Set-Cookie', cookie);
  return new Response(JSON.stringify(body), { status, headers });
}

function cookies(value: string, uid: string, maxAge: number): string[] {
  const secure = process.env.NODE_ENV === 'production' && !process.env.FIREBASE_AUTH_EMULATOR_HOST ? '; Secure' : '';
  const common = `Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`;
  // La segunda no es secreta: solo dice al navegador de quién es la sesión que ya tiene el servidor.
  return [`${SESSION_COOKIE}=${value}; HttpOnly; ${common}`, `${SESSION_HINT_COOKIE}=${uid}; ${common}`];
}

/** Evita que otro sitio fije o borre la sesión: el navegador siempre manda Origin en POST y DELETE. */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** `POST /api/auth/session/` con `{ idToken }`. */
export async function openSession(request: Request): Promise<Response> {
  if (!isSameOrigin(request)) return reply({ error: 'Origen no permitido' }, 403);
  const body = (await request.json().catch(() => null)) as { idToken?: unknown } | null;
  const idToken = typeof body?.idToken === 'string' ? body.idToken : '';
  const user = idToken ? await verifyIdToken(idToken) : null;
  if (!user) return reply({ error: 'Token inválido' }, 401);

  if (hasServerCredential()) {
    try {
      const { createSessionCookie } = await import('./admin');
      const value = await createSessionCookie(idToken, MAX_AGE_SECONDS * 1000);
      return reply({ ok: true }, 200, cookies(value, user.id, MAX_AGE_SECONDS));
    } catch (err) {
      console.error('Cookie de sesión de Firebase:', err instanceof Error ? err.message : err);
    }
  }
  // Sin credencial la cookie es el ID token, que dura una hora; el cliente la renueva con cada token nuevo.
  return reply({ ok: true }, 200, cookies(idToken, user.id, user.exp - Math.floor(Date.now() / 1000)));
}

/** `DELETE /api/auth/session/`. */
export function closeSession(request: Request): Response {
  if (!isSameOrigin(request)) return reply({ error: 'Origen no permitido' }, 403);
  return reply({ ok: true }, 200, cookies('', '', 0));
}
