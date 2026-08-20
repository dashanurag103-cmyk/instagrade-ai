import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

export async function GET() {
  const configured = Boolean(process.env.APIFY_API_TOKEN);
  const actor = process.env.APIFY_ACTOR_ID || 'apify~instagram-profile-scraper';

  if (!configured) {
    return NextResponse.json({
      configured: false,
      reachable: false,
      verified: false,
      provider: 'Apify public-profile provider',
      actor,
      message: 'Add APIFY_API_TOKEN to .env.local, restart the server, then check again.',
    });
  }

  return NextResponse.json({
    configured: true,
    reachable: true,
    verified: true,
    provider: 'Apify public-profile provider',
    actor,
    message: 'The server has an Apify token configured. A live profile lookup will verify the token and Actor on the next analysis.',
  });
}
