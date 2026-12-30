import { NextResponse, type NextRequest } from 'next/server';
import { isFirebaseBackend } from '@/backend/firebase/config';
import { getBearerUser, handleRpc } from '@/backend/firebase/server';
import { checkRateLimit, getClientIp } from '@/utils/rateLimit';

export const runtime = 'nodejs';

/** Equivalente de `supabase.rpc()` con Firebase; lo usan la web y la app móvil. */
export async function POST(request: NextRequest, context: { params: Promise<{ name: string }> }) {
  if (!isFirebaseBackend()) return NextResponse.json({ error: 'not_found' }, { status: 404 });

  const { name } = await context.params;
  const user = await getBearerUser(request);
  const rate = await checkRateLimit(`backend-rpc:${user?.id ?? getClientIp(request)}`, 60, 60_000);
  if (!rate.allowed) {
    return NextResponse.json({ error: 'Demasiadas solicitudes. Intenta de nuevo en un momento.' }, { status: 429 });
  }

  const body: unknown = await request.json().catch(() => null);
  const args = body && typeof body === 'object' && !Array.isArray(body) ? (body as Record<string, unknown>) : {};
  return handleRpc(name, args, user?.id ?? null);
}
