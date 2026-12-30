import { describe, expect, it } from 'vitest';

import { mapSupabaseAuthError } from '@/features/auth/utils/mapSupabaseAuthError';

describe('mapSupabaseAuthError', () => {
  it('traduce credenciales inválidas', () => {
    expect(mapSupabaseAuthError(new Error('Invalid login credentials'))).toBe('Correo o contraseña incorrectos.');
  });

  it('traduce los códigos de Firebase a los mismos mensajes', () => {
    const error = (code: string) => mapSupabaseAuthError(new Error(`Firebase: Error (${code}).`), 'Fallo genérico');
    expect(error('auth/invalid-credential')).toBe('Correo o contraseña incorrectos.');
    expect(error('auth/email-already-in-use')).toContain('ya está registrado');
    expect(error('auth/too-many-requests')).toContain('Demasiados intentos');
    expect(error('auth/network-request-failed')).toContain('No pudimos conectar');
    expect(error('auth/internal-error')).toBe('Fallo genérico');
  });

  it('usa fallback para errores desconocidos largos', () => {
    const long = 'x'.repeat(250);
    expect(mapSupabaseAuthError(new Error(long), 'Fallo genérico')).toBe('Fallo genérico');
  });
});
