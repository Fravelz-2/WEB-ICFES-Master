import type { Row, ServerStore } from './types';

/** Sin 0/O/1/I, para que se lea bien. */
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomCode(): string {
  // 32 símbolos: cada byte da 5 bits sin sesgo.
  return Array.from(crypto.getRandomValues(new Uint8Array(8)), (byte) => ALPHABET[byte % 32]).join('');
}

/** Código de invitación del usuario; lo genera si su fila existe y aún no lo tiene. */
export async function ensureReferralCode(store: ServerStore, userId: string): Promise<string | null> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const candidate = randomCode();
    const result = await store.transaction(async (tx) => {
      const user = await tx.get('users', userId);
      if (!user) return { code: null };
      if (typeof user.referral_code === 'string' && user.referral_code) return { code: user.referral_code };
      if (await tx.get('referral_codes', candidate)) return null;
      tx.set('referral_codes', candidate, { code: candidate, user_id: userId });
      tx.set('users', userId, { referral_code: candidate });
      return { code: candidate };
    });
    if (result) return result.code;
  }
  throw new Error('No se pudo generar un código de referido único');
}

export async function applyReferralCode(store: ServerStore, inviteeId: string, args: Row): Promise<boolean> {
  const code = String(args.p_referral_code ?? '')
    .trim()
    .toUpperCase();
  if (!/^[A-Z0-9]{4,16}$/.test(code)) return false;
  const source = args.p_source === 'app' ? 'app' : 'web';

  return store.transaction(async (tx) => {
    const [owner, invitee, referral] = await Promise.all([
      tx.get('referral_codes', code),
      tx.get('users', inviteeId),
      tx.get('referrals', inviteeId),
    ]);
    const referrerId = owner?.user_id;
    if (typeof referrerId !== 'string' || referrerId === inviteeId || !invitee) return false;
    // Quien invitó no cambia nunca: solo se anota la primera vez.
    if (invitee.referred_by) return true;
    tx.set('users', inviteeId, { referred_by: referrerId });
    if (!referral) {
      tx.set('referrals', inviteeId, {
        id: inviteeId,
        referrer_id: referrerId,
        invitee_id: inviteeId,
        status: 'pending',
        source,
        created_at: new Date().toISOString(),
      });
    }
    return true;
  });
}
