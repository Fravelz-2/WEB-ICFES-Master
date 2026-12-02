import { useMemo, useSyncExternalStore } from 'react';

const storageKey = 'icfes-roadmap-preview-v1';
const empty = '[]';
let memory = empty;

function subscribe(onChange: () => void) {
  window.addEventListener(storageKey, onChange);
  return () => window.removeEventListener(storageKey, onChange);
}

function getSnapshot() {
  try {
    return window.sessionStorage.getItem(storageKey) ?? memory;
  } catch {
    return memory;
  }
}

function readCompleted(value: string): Set<string> {
  try {
    const parsed: unknown = JSON.parse(value);
    return new Set(Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : []);
  } catch {
    return new Set();
  }
}

export function useRoadmapPreviewProgress() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, () => empty);
  return useMemo(() => readCompleted(snapshot), [snapshot]);
}

export function markPreviewCompleted(id: string) {
  const ids = readCompleted(getSnapshot());
  if (ids.has(id)) return;
  ids.add(id);
  memory = JSON.stringify([...ids]);
  try {
    window.sessionStorage.setItem(storageKey, memory);
  } catch {
    // A tab-local snapshot still works when storage is disabled.
  }
  window.dispatchEvent(new Event(storageKey));
}
