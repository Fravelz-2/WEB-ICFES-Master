import {
  getActiveSessionEpoch,
  resolveStreakScopeFromStorage,
} from '@/services/streak/streakService';
import type { StreakScope } from '@/services/streak/streakTypes';

export type AttemptHistoryKind = 'full-exam' | 'practice';

/** Account, session and local history an attempt was submitted from; a late save must match all three. */
export type AttemptOrigin = {
  kind: AttemptHistoryKind;
  scope: StreakScope;
  sessionEpoch: string;
  historyEpoch: string;
};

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

export function captureAttemptOrigin(kind: AttemptHistoryKind): AttemptOrigin {
  return {
    kind,
    scope: resolveStreakScopeFromStorage(),
    sessionEpoch: getActiveSessionEpoch(),
    historyEpoch: readHistoryEpoch(kind),
  };
}

/** Same account and same login session as when the attempt was submitted. */
export function isAttemptSessionCurrent(origin: AttemptOrigin): boolean {
  return origin.scope === resolveStreakScopeFromStorage() && origin.sessionEpoch === getActiveSessionEpoch();
}

/** Same session and the local history was not cleared since submit. */
export function isAttemptOriginCurrent(origin: AttemptOrigin): boolean {
  return isAttemptSessionCurrent(origin) && origin.historyEpoch === readHistoryEpoch(origin.kind);
}
