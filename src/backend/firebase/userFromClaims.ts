/** Usuario con la forma del de Supabase. El rol sale del custom claim, nunca de un dato editable. */
export interface BackendUser {
  id: string;
  email?: string;
  user_metadata: { display_name?: string; full_name?: string; avatar_url?: string; picture?: string };
  app_metadata: { role?: string; provider?: string };
  aud: string;
  created_at: string;
}

const optional = (value: unknown) => (typeof value === 'string' && value ? value : undefined);

export function userFromClaims(uid: string, claims: Record<string, unknown>): BackendUser {
  const name = optional(claims.name);
  const picture = optional(claims.picture);
  const provider = (claims.firebase as { sign_in_provider?: unknown } | undefined)?.sign_in_provider;
  return {
    id: uid,
    email: optional(claims.email),
    user_metadata: { display_name: name, full_name: name, avatar_url: picture, picture },
    app_metadata: { role: optional(claims.role), provider: optional(provider) },
    aud: 'authenticated',
    created_at: '',
  };
}
