/** Configuración de Firebase leída del entorno. Sin SDK: se puede importar desde navegador, middleware y servidor. */

export interface FirebasePublicConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
}

export function isFirebaseBackend(): boolean {
  return process.env.NEXT_PUBLIC_BACKEND === 'firebase';
}

export function getFirebasePublicConfig(): FirebasePublicConfig | null {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY || '';
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || '';
  if (!apiKey || !projectId) return null;
  return {
    apiKey,
    projectId,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || `${projectId}.firebaseapp.com`,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || '',
  };
}

export function emulatorsEnabled(): boolean {
  return process.env.NEXT_PUBLIC_FIREBASE_EMULATORS === '1';
}

export interface ServiceAccount {
  projectId: string;
  clientEmail: string;
  privateKey: string;
}

/** `FIREBASE_SERVICE_ACCOUNT`: JSON en una línea o en base64. Devuelve null si falta o no es válido. */
export function readServiceAccount(raw = process.env.FIREBASE_SERVICE_ACCOUNT): ServiceAccount | null {
  const text = raw?.trim();
  if (!text) return null;
  try {
    const json = JSON.parse(text.startsWith('{') ? text : Buffer.from(text, 'base64').toString('utf8')) as Record<
      string,
      unknown
    >;
    const { project_id: projectId, client_email: clientEmail, private_key: privateKey } = json;
    if (typeof projectId !== 'string' || typeof clientEmail !== 'string' || typeof privateKey !== 'string') return null;
    return { projectId, clientEmail, privateKey: privateKey.replace(/\\n/g, '\n') };
  } catch {
    return null;
  }
}

/** Hay con qué abrir el Admin SDK: credencial real o emulador de Firestore. */
export function hasServerCredential(): boolean {
  return Boolean(process.env.FIRESTORE_EMULATOR_HOST) || readServiceAccount() !== null;
}
