import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

export async function GET() {
  return NextResponse.json({
    ok: true,
    aiConfigured: Boolean(process.env.GEMINI_API_KEY),
    instagramConfigured: Boolean(process.env.INSTAGRAM_ACCESS_TOKEN && process.env.INSTAGRAM_IG_USER_ID && process.env.INSTAGRAM_GRAPH_VERSION),
  });
}
