import { createRemoteJWKSet, decodeJwt, decodeProtectedHeader, importX509, jwtVerify, type JWTPayload } from 'jose';
import { emulatorsEnabled, getFirebasePublicConfig } from './config';
import { userFromClaims, type BackendUser } from './userFromClaims';

/** Verificación de tokens con las claves públicas de Google. Sin Admin SDK: sirve en middleware y rutas. */

const ID_TOKEN_KEYS = new URL(
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
);
const SESSION_CERTS = 'https://www.googleapis.com/identitytoolkit/v3/relyingparty/publicKeys';
const CERTS_TTL_MS = 60 * 60 * 1000;

/** El emulador de Auth firma con `alg: none`. Solo se acepta en local y con su variable de servidor puesta. */
function acceptsUnsigned(): boolean {
  return emulatorsEnabled() && Boolean(process.env.FIREBASE_AUTH_EMULATOR_HOST) && !process.env.VERCEL;
}

let idTokenKeys: ReturnType<typeof createRemoteJWKSet> | undefined;
let certs: { at: number; byKid: Record<string, string> } | undefined;

async function sessionKey(kid: string | undefined) {
  if (!certs || Date.now() - certs.at > CERTS_TTL_MS || !certs.byKid[kid ?? '']) {
    const response = await fetch(SESSION_CERTS);
    if (!response.ok) throw new Error(`Certificados de sesión: ${response.status}`);
    certs = { at: Date.now(), byKid: (await response.json()) as Record<string, string> };
  }
  const pem = certs.byKid[kid ?? ''];
  if (!pem) throw new Error('Clave de sesión desconocida');
  return importX509(pem, 'RS256');
}

async function readClaims(token: string, issuer: string, session: boolean, audience: string): Promise<JWTPayload> {
  if (acceptsUnsigned() && decodeProtectedHeader(token).alg === 'none') {
    const claims = decodeJwt(token);
    if (claims.iss !== issuer || claims.aud !== audience || Number(claims.exp) * 1000 < Date.now()) {
      throw new Error('Token de emulador inválido');
    }
    return claims;
  }
  const options = { issuer, audience, algorithms: ['RS256'] };
  if (session) return (await jwtVerify(token, ({ kid }: { kid?: string }) => sessionKey(kid), options)).payload;
  idTokenKeys ??= createRemoteJWKSet(ID_TOKEN_KEYS);
  return (await jwtVerify(token, idTokenKeys, options)).payload;
}

async function verify(token: string, session: boolean): Promise<(BackendUser & { exp: number }) | null> {
  const projectId = getFirebasePublicConfig()?.projectId;
  if (!projectId) return null;
  const host = session ? 'session.firebase.google.com' : 'securetoken.google.com';
  try {
    const claims = await readClaims(token, `https://${host}/${projectId}`, session, projectId);
    if (!claims.sub || !claims.exp) return null;
    return { ...userFromClaims(claims.sub, claims), exp: claims.exp };
  } catch {
    return null;
  }
}

/** Token de un encabezado `Authorization: Bearer`. */
export const verifyIdToken = (token: string) => verify(token, false);

/** Cookie `__session`: cookie de sesión de Firebase o, si el servidor no tiene credencial, el propio ID token. */
export async function verifySessionCookie(cookie: string) {
  return (await verify(cookie, true)) ?? (await verify(cookie, false));
}
