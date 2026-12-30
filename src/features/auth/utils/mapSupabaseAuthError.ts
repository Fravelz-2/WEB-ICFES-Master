/**
 * Traduce errores típicos de Supabase Auth y Firebase Auth (`auth/…`) a español legible para el usuario.
 */
export const REQUIRES_EMAIL_CONFIRMATION = 'REQUIRES_EMAIL_CONFIRMATION';

const INVALID_CREDENTIALS = 'Correo o contraseña incorrectos.';
const ALREADY_REGISTERED = 'Este correo ya está registrado. Inicia sesión o usa “Olvidé mi contraseña”.';
const WEAK_PASSWORD = 'La contraseña no cumple los requisitos de seguridad.';
const SIGNUP_DISABLED = 'El registro con correo está desactivado. Contacta al administrador.';
const TOO_MANY_REQUESTS = 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.';
const NETWORK =
  'No pudimos conectar con el servidor de cuentas. Revisa tu internet o sigue en modo demo: tu progreso se guarda en este navegador.';
const GOOGLE_FAILED = 'No se pudo iniciar sesión con Google. Inténtalo de nuevo.';
const EXPIRED_LINK = 'El enlace de recuperación ha expirado. Por favor, solicita uno nuevo.';

const FIREBASE_MESSAGES: Record<string, string> = {
  'auth/invalid-credential': INVALID_CREDENTIALS,
  'auth/invalid-login-credentials': INVALID_CREDENTIALS,
  'auth/wrong-password': INVALID_CREDENTIALS,
  'auth/user-not-found': INVALID_CREDENTIALS,
  'auth/invalid-email': INVALID_CREDENTIALS,
  'auth/email-already-in-use': ALREADY_REGISTERED,
  'auth/account-exists-with-different-credential': ALREADY_REGISTERED,
  'auth/weak-password': WEAK_PASSWORD,
  'auth/password-does-not-meet-requirements': WEAK_PASSWORD,
  'auth/operation-not-allowed': SIGNUP_DISABLED,
  'auth/admin-restricted-operation': SIGNUP_DISABLED,
  'auth/too-many-requests': TOO_MANY_REQUESTS,
  'auth/network-request-failed': NETWORK,
  'auth/popup-closed-by-user': GOOGLE_FAILED,
  'auth/cancelled-popup-request': GOOGLE_FAILED,
  'auth/popup-blocked': GOOGLE_FAILED,
  'auth/unauthorized-domain': GOOGLE_FAILED,
  'auth/expired-action-code': EXPIRED_LINK,
  'auth/invalid-action-code': EXPIRED_LINK,
};

export function mapSupabaseAuthError(err: unknown, fallback = 'Ha ocurrido un error. Intenta de nuevo.'): string {
  const raw = err instanceof Error ? err.message : typeof err === 'string' ? err : String(err);

  if (raw === REQUIRES_EMAIL_CONFIRMATION) {
    return 'Revisa tu correo para confirmar tu cuenta antes de iniciar sesión.';
  }

  const lower = raw.toLowerCase();
  const firebaseCode = /auth\/[a-z-]+/.exec(lower)?.[0];
  if (firebaseCode) return FIREBASE_MESSAGES[firebaseCode] ?? fallback;

  if (lower.includes('invalid login credentials') || lower.includes('invalid_credentials')) {
    return INVALID_CREDENTIALS;
  }

  if (lower.includes('email not confirmed') || lower.includes('email_not_confirmed')) {
    return 'Debes confirmar tu correo antes de iniciar sesión. Revisa tu bandeja de entrada.';
  }

  if (lower.includes('user already registered') || lower.includes('already registered')) {
    return ALREADY_REGISTERED;
  }

  if (lower.includes('password') && lower.includes('least')) {
    return WEAK_PASSWORD;
  }

  if (lower.includes('signup') && lower.includes('disabled')) {
    return SIGNUP_DISABLED;
  }

  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return TOO_MANY_REQUESTS;
  }

  if (lower.includes('network') || lower.includes('fetch')) {
    return NETWORK;
  }

  if (lower.includes('oauth_no_url')) {
    return GOOGLE_FAILED;
  }

  if (lower.includes('supabase no configurado')) {
    return 'Las cuentas no están disponibles por ahora. Usa el modo demo: tu progreso se guarda en este navegador.';
  }

  return raw.length > 0 && raw.length < 200 ? raw : fallback;
}
