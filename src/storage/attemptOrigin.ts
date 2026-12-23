import type { StreakScope } from '@/services/streak/streakTypes';

export type AttemptHistoryKind = 'full-exam' | 'practice';

/**
 * Authenticated account an attempt belongs to, and the login session it was taken in.
 * Set from the auth session itself, never from the streak marker, which a wipe or a pending demo
 * migration can leave missing or stale while the account stays the same.
 */
export type AttemptIdentity = { uid: string | null; sessionEpoch: string };

/** Account, session and local history an attempt was submitted from; a late save must match all three. */
export type AttemptOrigin = {
  kind: AttemptHistoryKind;
  scope: StreakScope;
  uid: string | null;
  sessionEpoch: string;
  historyEpoch: string;
};

// Not removed by clearLocalClientData nor by sessionStorage.clear(): erasing progress keeps the session.
const ACCOUNT_KEY = 'icfes_attempt_account';
const SESSION_EPOCH_KEY = 'icfes_active_session_epoch';
const HISTORY_EPOCH_PREFIX = 'icfes_attempt_history_epoch';

function historyEpochKey(kind: AttemptHistoryKind): string {
  return `${HISTORY_EPOCH_PREFIX}:${kind}`;
}

function readHistoryEpoch(kind: AttemptHistoryKind): string {
  if (typeof window === 'undefined') return '0';
  return localStorage.getItem(historyEpochKey(kind)) ?? '0';
}

/** Called whenever the local history of that kind is cleared; pending saves from before are dropped. */
export function bumpAttemptHistoryEpoch(kind: AttemptHistoryKind): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(historyEpochKey(kind), String(Number(readHistoryEpoch(kind)) + 1));
}

export function getAttemptIdentity(): AttemptIdentity {
  if (typeof window === 'undefined') return { uid: null, sessionEpoch: '0' };
  return {
    uid: localStorage.getItem(ACCOUNT_KEY),
    sessionEpoch: localStorage.getItem(SESSION_EPOCH_KEY) ?? '0',
  };
}

/**
 * Publish the authenticated account before the UI sees it. A repeated notification of the same
 * account keeps the session; login, logout and account switch start a new one.
 */
export function setAttemptIdentity(uid: string | null): void {
  if (typeof window === 'undefined') return;
  const current = getAttemptIdentity();
  if (current.uid === uid) return;
  localStorage.setItem(SESSION_EPOCH_KEY, String(Number(current.sessionEpoch) + 1));
  if (uid) localStorage.setItem(ACCOUNT_KEY, uid);
  else localStorage.removeItem(ACCOUNT_KEY);
}

/** Same account and same login session as `identity`. */
export function isAttemptIdentityCurrent(identity: AttemptIdentity): boolean {
  const current = getAttemptIdentity();
  return identity.uid === current.uid && identity.sessionEpoch === current.sessionEpoch;
}

export function captureAttemptOrigin(kind: AttemptHistoryKind, identity = getAttemptIdentity()): AttemptOrigin {
  return {
    kind,
    scope: identity.uid ?? 'demo',
    uid: identity.uid,
    sessionEpoch: identity.sessionEpoch,
    historyEpoch: readHistoryEpoch(kind),
  };
}

/** Same account and same login session as when the attempt was submitted. */
export function isAttemptSessionCurrent(origin: AttemptOrigin): boolean {
  return isAttemptIdentityCurrent(origin);
}

/** Same session and the local history was not cleared since submit. */
export function isAttemptOriginCurrent(origin: AttemptOrigin): boolean {
  return isAttemptSessionCurrent(origin) && origin.historyEpoch === readHistoryEpoch(origin.kind);
}
