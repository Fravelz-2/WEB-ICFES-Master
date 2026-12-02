import { ensureDemoCoinsMinimum } from '@/services/demo/demoCoins';
import { resolvePostAuthEntryPath } from '@/services/persistence/skillLevelPersistence';
import { useUiSessionStore } from '@/store/uiSessionStore';

function syncDemoSessionCookie(method: 'POST' | 'DELETE') {
  return fetch('/api/demo/session/', { method });
}

/** Confirma la sesión en el servidor antes de activar el modo demo local. */
export async function enterDemoMode() {
  if (typeof window === 'undefined') return;

  const response = await syncDemoSessionCookie('POST');
  if (!response.ok) throw new Error('No se pudo iniciar la sesión de demo.');

  ensureDemoCoinsMinimum();
  useUiSessionStore.getState().setDemoMode(true);
}

/** Activa demo y lleva a la evaluación inicial solo si aún no se completó. */
export async function enterDemoModeWithAssessment(navigate?: (path: string) => void) {
  if (typeof window === 'undefined') return;

  await enterDemoMode();
  const path = await resolvePostAuthEntryPath({ demoMode: true }, null);

  if (navigate) {
    navigate(path);
    return;
  }
  window.location.href = path;
}

/** Sale del demo e ir al inicio sin tocar el store antes de navegar. */
export function exitDemoModeToHome() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('demoMode');
  void syncDemoSessionCookie('DELETE').catch(() => {});
  window.location.replace('/');
}
