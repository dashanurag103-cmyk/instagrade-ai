import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

type Status = {
  configured: boolean;
  reachable: boolean;
  verified: boolean;
  message: string;
  account?: { id?: string; username?: string; name?: string };
};

export async function GET() {
  const version = process.env.INSTAGRAM_GRAPH_VERSION?.trim();
  const igUserId = process.env.INSTAGRAM_IG_USER_ID?.trim();
  const token = process.env.INSTAGRAM_ACCESS_TOKEN?.trim();

  if (!version || !igUserId || !token) {
    const status: Status = {
      configured: false,
      reachable: false,
      verified: false,
      message: 'Meta Instagram credentials are not configured on this server.',
    };
    return NextResponse.json(status);
  }

  const url = new URL(`https://graph.facebook.com/${version}/${encodeURIComponent(igUserId)}`);
  url.searchParams.set('fields', 'id,username,name');
  url.searchParams.set('access_token', token);

  try {
    const response = await fetch(url.toString(), { cache: 'no-store' });
    const payload = (await response.json().catch(() => null)) as any;

    if (!response.ok) {
      const message = String(payload?.error?.message || 'Meta rejected the verification request.');
      const status: Status = {
        configured: true,
        reachable: true,
        verified: false,
        message,
      };
      return NextResponse.json(status, { status: 200 });
    }

    const status: Status = {
      configured: true,
      reachable: true,
      verified: true,
      message: 'Meta credentials are working.',
      account: {
        id: payload?.id ? String(payload.id) : undefined,
        username: payload?.username ? String(payload.username) : undefined,
        name: payload?.name ? String(payload.name) : undefined,
      },
    };
    return NextResponse.json(status);
  } catch {
    const status: Status = {
      configured: true,
      reachable: false,
      verified: false,
      message: 'The server could not reach Meta right now.',
    };
    return NextResponse.json(status, { status: 200 });
  }
}
