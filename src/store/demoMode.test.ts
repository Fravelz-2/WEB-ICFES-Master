import { describe, expect, it, vi, beforeEach } from 'vitest';

import { enterDemoMode, enterDemoModeWithAssessment, exitDemoModeToHome } from '@/store/demoMode';
import { useUiSessionStore } from '@/store/uiSessionStore';
import { DEMO_COINS_MIN } from '@/services/demo/demoCoins';

describe('demoMode', () => {
  const storage = new Map<string, string>();

  beforeEach(() => {
    storage.clear();
    useUiSessionStore.setState({
      hydrated: false,
      demoMode: false,
      sidebarExpanded: false,
    });
    vi.restoreAllMocks();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true }));
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => {
        storage.set(key, value);
      },
      removeItem: (key: string) => {
        storage.delete(key);
      },
      clear: () => storage.clear(),
    });
  });

  it('persiste demoMode y actualiza el store', async () => {
    await enterDemoMode();
    expect(storage.get('demoMode')).toBe('true');
    expect(storage.get('icfes_demo_coins')).toBe(String(DEMO_COINS_MIN));
    expect(useUiSessionStore.getState().demoMode).toBe(true);
  });

  it('sale del demo y redirige al home', () => {
    storage.set('demoMode', 'true');
    const replace = vi.fn();
    vi.stubGlobal('location', { replace });

    exitDemoModeToHome();

    expect(storage.has('demoMode')).toBe(false);
    expect(replace).toHaveBeenCalledWith('/');
  });

  it('enterDemoModeWithAssessment salta la evaluación si demo ya la completó', async () => {
    storage.set('icfes_level_assessment_done_demo', 'true');
    storage.set('icfes_skill_level_demo', 'basics');

    const navigate = vi.fn();

    await enterDemoModeWithAssessment(navigate);

    expect(navigate).toHaveBeenCalledWith('/ruta-aprendizaje?area=lectura-critica&etapa=facil');
  });

  it('espera la sesión de demo del servidor antes de navegar', async () => {
    const { promise, resolve } = Promise.withResolvers<{ ok: boolean }>();
    const fetchSession = vi.fn().mockReturnValue(promise);
    vi.stubGlobal('fetch', fetchSession);
    const navigate = vi.fn();

    const result = enterDemoModeWithAssessment(navigate);

    expect(fetchSession).toHaveBeenCalledWith('/api/demo/session/', { method: 'POST' });
    expect(navigate).not.toHaveBeenCalled();
    expect(storage.has('demoMode')).toBe(false);

    resolve({ ok: true });
    await result;

    expect(navigate).toHaveBeenCalledWith('/evaluacion-nivel?context=demo');
    expect(storage.get('demoMode')).toBe('true');
  });

  it('no entra al demo si el servidor rechaza la sesión', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }));
    const navigate = vi.fn();

    await expect(enterDemoModeWithAssessment(navigate)).rejects.toThrow('No se pudo iniciar la sesión de demo.');

    expect(storage.has('demoMode')).toBe(false);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('enterDemoModeWithAssessment usa location.href sin navigate', async () => {
    storage.set('icfes_level_assessment_done_demo', 'true');
    storage.set('icfes_skill_level_demo', 'basics');

    const hrefSetter = vi.fn();
    let hrefValue = '';
    vi.stubGlobal('location', {
      get href() {
        return hrefValue;
      },
      set href(value: string) {
        hrefValue = value;
        hrefSetter(value);
      },
    });

    await enterDemoModeWithAssessment();

    expect(hrefSetter).toHaveBeenCalledWith('/ruta-aprendizaje?area=lectura-critica&etapa=facil');
  });
});
