import { NextRequest, NextResponse } from 'next/server';
import { hasBackendEnv } from '@/config/backend';
import { fetchPublicProfile } from '@/services/profile/publicProfileServer';
import { PUBLIC_PROFILE_ID_REGEX } from '@/services/profile/publicProfileView';
import { checkRateLimit, getClientIp } from '@/utils/rateLimit';

export const runtime = 'nodejs';

type RouteContext = {
  params: Promise<{ userId: string }>;
};

export async function GET(request: NextRequest, context: RouteContext) {
  const ip = getClientIp(request);
  const rate = await checkRateLimit(`profile-public:${ip}`, 30, 60_000);
  if (!rate.allowed) {
    return NextResponse.json({ error: 'too_many_requests' }, { status: 429 });
  }

  const { userId } = await context.params;

  if (!userId || !PUBLIC_PROFILE_ID_REGEX.test(userId)) {
    return NextResponse.json({ error: 'invalid_id' }, { status: 400 });
  }

  if (!hasBackendEnv()) {
    return NextResponse.json({ error: 'unavailable' }, { status: 503 });
  }

  try {
    const payload = await fetchPublicProfile(userId);

    if (!payload) {
      return NextResponse.json({ error: 'not_found' }, { status: 404 });
    }

    return NextResponse.json(payload);
  } catch (err) {
    console.error('public profile API:', err);
    return NextResponse.json({ error: 'server' }, { status: 500 });
  }
}
