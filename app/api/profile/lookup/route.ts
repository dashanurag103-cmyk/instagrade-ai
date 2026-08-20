import { NextResponse } from 'next/server';
import { InstagramLookupError, lookupProfessionalPublicProfile } from '../../../../lib/instagram';
import { analyzeLiveProfile, buildLiveSignals } from '../../../../lib/live-scoring';
import { generateAIProfileInsight } from '../../../../lib/ai-profile';
import type { AccountTypeId } from '../../../../lib/data';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const input = String(body?.profile || '');
    const accountType = String(body?.accountType || 'creator') as AccountTypeId;
    const goals = Array.isArray(body?.goals) ? body.goals.map(String) : [];
    const customGoal = String(body?.customGoal || '').trim();

    const profile = await lookupProfessionalPublicProfile(input);
    const score = analyzeLiveProfile(profile, accountType, goals);
    const signals = buildLiveSignals(profile);

    const ai = await generateAIProfileInsight({
      profile: {
        username: profile.username,
        name: profile.name,
        biography: profile.biography,
        website: profile.website,
        followers_count: profile.followers_count,
        media_count: profile.media_count,
        captions: profile.media.map((item) => item.caption || '').filter(Boolean).slice(0, 20),
      },
      accountType,
      goals,
      score: {
        overall: score.overall,
        categories: score.categories.map((item) => ({ label: item.label, score: item.score, priority: item.priority, note: item.note })),
        highestPriority: score.highestPriority,
        quickWins: score.quickWins,
      },
    });

    return NextResponse.json({
      ok: true,
      profile,
      score,
      signals,
      ai,
      meta: {
        analyzedAt: new Date().toISOString(),
        customGoal: customGoal || null,
        aiEnabled: ai.enabled,
        note: 'Highlights are not included in this API layer yet, so they are not scored as if they were observed.',
      },
    });
  } catch (error) {
    if (error instanceof InstagramLookupError) {
      const status = error.code === 'NOT_FOUND' ? 404 : error.code === 'NOT_CONFIGURED' ? 503 : error.code === 'UNAVAILABLE' ? 403 : 502;
      return NextResponse.json({ ok: false, code: error.code, message: error.message }, { status });
    }
    return NextResponse.json({ ok: false, code: 'BAD_REQUEST', message: 'Could not process this profile lookup.' }, { status: 400 });
  }
}
