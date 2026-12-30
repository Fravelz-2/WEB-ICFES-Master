import { closeSession, openSession } from '@/backend/firebase/session';

export const runtime = 'nodejs';

/** Fija la cookie `__session` que lee el middleware, a partir del ID token de Firebase. */
export const POST = openSession;

export const DELETE = closeSession;
