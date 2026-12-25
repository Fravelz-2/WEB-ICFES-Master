import { getAttemptIdentity } from './attemptOrigin';
import type { AttemptWithQuestions } from './progressStorageTypes';
import { STORAGE_KEYS } from './progressStorageTypes';

/**
 * Who a local attempt record belongs to: the account uid, or 'demo' for a guest. Records saved
 * before this field existed have no owner and are never shown, exported or migrated for anyone.
 */
export type AttemptOwner = string;
export type OwnedAttempt = AttemptWithQuestions & { ownerId?: AttemptOwner };

/** Owner of the current session: the signed-in account, or 'demo' without one. */
export function currentAttemptOwner(): AttemptOwner {
  return getAttemptIdentity().uid ?? 'demo';
}

/**
 * Owner whose local records a view of `userId` may read: only when it is also the current session,
 * so a view still labelled with another account gets nothing. Null means no local records.
 */
export function localAttemptOwnerFor(userId: string | null | undefined): AttemptOwner | null {
  const requested = userId && userId !== 'demo' ? userId : 'demo';
  return requested === currentAttemptOwner() ? requested : null;
}

/** Every record under `storageKey`, whatever its owner. Only for writes that keep other owners' records. */
export function readAllAttemptRecords(storageKey: string): OwnedAttempt[] {
  const stored = localStorage.getItem(storageKey);
  return stored ? JSON.parse(stored) : [];
}

function readOwned(storageKey: string, owner: AttemptOwner | null): AttemptWithQuestions[] {
  if (owner === null) return [];
  return readAllAttemptRecords(storageKey).filter((record) => record.ownerId === owner);
}

/** Full exams of `owner` (default: the current session). */
export const getStoredExams = (owner: AttemptOwner | null = currentAttemptOwner()): AttemptWithQuestions[] =>
  readOwned(STORAGE_KEYS.EXAMS, owner);

/** Practices of `owner` (default: the current session). */
export const getStoredPractices = (owner: AttemptOwner | null = currentAttemptOwner()): AttemptWithQuestions[] =>
  readOwned(STORAGE_KEYS.PRACTICE, owner);
