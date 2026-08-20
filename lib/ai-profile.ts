export type AIProfileInsight = {
  enabled: boolean;
  summary?: string;
  positioning?: string;
  topIssues?: { title: string; why: string; fix: string }[];
  bioSuggestion?: string;
  actionPlan?: string[];
  confidence?: 'high' | 'medium' | 'low';
  note?: string;
};

type GenerateInput = {
  profile: {
    username: string;
    name?: string;
    biography?: string;
    website?: string;
    followers_count?: number;
    media_count?: number;
    captions: string[];
  };
  accountType: string;
  goals: string[];
  score: {
    overall: number;
    categories: { label: string; score: number; priority: string; note: string }[];
    highestPriority: { title: string; body: string; recommendation: string };
    quickWins: string[];
  };
};

const fallback: AIProfileInsight = {
  enabled: false,
  note: 'AI is not configured. The rule-based audit is still active.',
};

function extractJson(text: string) {
  const cleaned = text.trim().replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```$/i, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  return start >= 0 && end > start ? cleaned.slice(start, end + 1) : cleaned;
}

export async function generateAIProfileInsight(input: GenerateInput): Promise<AIProfileInsight> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return fallback;

  const model = process.env.GEMINI_MODEL || 'gemini-3.6-flash';
  const prompt = [
    'You are InstaGrade AI, an Instagram profile optimization analyst.',
    'Analyze only the profile data supplied below. Do not invent missing Instagram data, follower demographics, engagement rates, or visual details you were not given.',
    'Be practical and specific. The selected account type changes what “good” means.',
    'Return JSON only with keys: summary, positioning, topIssues, bioSuggestion, actionPlan, confidence.',
    'topIssues must contain at most 3 objects with title, why, fix. actionPlan must contain at most 5 short steps.',
    'If the bio is already strong, improve it lightly instead of rewriting it for no reason.',
    JSON.stringify(input),
  ].join('\n\n');

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      cache: 'no-store',
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          maxOutputTokens: 1200,
        },
      }),
    });

    const payload = (await response.json().catch(() => null)) as any;
    if (!response.ok) {
      return { ...fallback, note: 'AI provider returned an error. The rule-based audit is still active.' };
    }

    const text = payload?.candidates?.[0]?.content?.parts?.map((part: any) => part?.text || '').join('') || '';
    if (!text) return { ...fallback, note: 'AI returned no usable result. The rule-based audit is still active.' };

    const parsed = JSON.parse(extractJson(text));
    return {
      enabled: true,
      summary: typeof parsed.summary === 'string' ? parsed.summary : undefined,
      positioning: typeof parsed.positioning === 'string' ? parsed.positioning : undefined,
      topIssues: Array.isArray(parsed.topIssues)
        ? parsed.topIssues.slice(0, 3).map((item: any) => ({
            title: String(item?.title || ''),
            why: String(item?.why || ''),
            fix: String(item?.fix || ''),
          })).filter((item: any) => item.title)
        : [],
      bioSuggestion: typeof parsed.bioSuggestion === 'string' ? parsed.bioSuggestion : undefined,
      actionPlan: Array.isArray(parsed.actionPlan) ? parsed.actionPlan.slice(0, 5).map(String) : [],
      confidence: ['high', 'medium', 'low'].includes(parsed.confidence) ? parsed.confidence : 'medium',
    };
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'Unknown provider error';
    return { ...fallback, note: `AI analysis could not be completed (${detail}). The rule-based audit is still active.` };
  }
}
