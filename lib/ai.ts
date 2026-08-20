import type { LiveAuditPayload } from "./types";

export type AIInsight = {
  enabled: boolean;
  positioning?: string;
  confidence?: "low" | "medium" | "high";
  summary?: string;
  topIssues?: Array<{ title: string; why: string; fix: string }>;
  bioSuggestion?: string;
  actionPlan?: string[];
  note?: string;
};

function extractJson(text: string) {
  const cleaned = text.replace(/```json|```/gi, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start >= 0 && end > start) return cleaned.slice(start, end + 1);
  return cleaned;
}

export async function analyzeWithGemini(payload: LiveAuditPayload): Promise<AIInsight> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return { enabled: false, note: "AI is not configured. The rule-based audit is still active." };
  }

  const model = process.env.GEMINI_MODEL || "gemini-3.6-flash";
  const p = payload.profile;
  const input = {
    accountType: payload.accountType,
    goal: payload.goal,
    profile: {
      username: p.username,
      fullName: p.fullName,
      biography: p.biography,
      followers: p.followers,
      following: p.following,
      postsCount: p.postsCount,
      isPrivate: p.isPrivate,
      verified: p.verified,
      isProfessional: p.isProfessional,
      businessCategory: p.businessCategory,
      externalUrl: p.externalUrl,
      recentCaptions: (p.latestPosts || []).filter((x) => x.caption).slice(0, 12).map((x) => x.caption),
    },
    score: payload.score,
  };

  const prompt = `You are InstaGrade, an Instagram profile improvement coach. Analyze only the observed data. Do not invent missing sections or pretend to have viewed images when you only have an image URL. Give practical, respectful advice. Account type: ${payload.accountType}. Goal: ${payload.goal}.

Observed profile JSON:
${JSON.stringify(input, null, 2)}

Return ONLY valid JSON with this exact shape:
{
  "positioning": "short phrase",
  "confidence": "low|medium|high",
  "summary": "2-3 sentence summary",
  "topIssues": [{"title":"...","why":"...","fix":"..."}],
  "bioSuggestion": "one suggested bio direction or empty string",
  "actionPlan": ["...","...","..."]
}
Limit topIssues to 3 items and actionPlan to 4 items.`;

  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(`Gemini request failed (${response.status}): ${message.slice(0, 220)}`);
  }

  const body = await response.json();
  const text = body?.candidates?.[0]?.content?.parts?.map((part: { text?: string }) => part.text || "").join("") || "";
  if (!text) throw new Error("Gemini returned an empty response.");
  const parsed = JSON.parse(extractJson(text));

  return {
    enabled: true,
    positioning: typeof parsed.positioning === "string" ? parsed.positioning : "Profile positioning analysis",
    confidence: parsed.confidence === "high" || parsed.confidence === "low" ? parsed.confidence : "medium",
    summary: typeof parsed.summary === "string" ? parsed.summary : undefined,
    topIssues: Array.isArray(parsed.topIssues) ? parsed.topIssues.slice(0, 3) : [],
    bioSuggestion: typeof parsed.bioSuggestion === "string" ? parsed.bioSuggestion : undefined,
    actionPlan: Array.isArray(parsed.actionPlan) ? parsed.actionPlan.slice(0, 4) : [],
  };
}


export async function answerWithGemini(payload: LiveAuditPayload, requestText: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return "AI is not configured yet. Add GEMINI_API_KEY to .env.local.";
  const model = process.env.GEMINI_MODEL || "gemini-3.6-flash";
  const p = payload.profile;
  const context = {
    accountType: payload.accountType,
    goal: payload.goal,
    username: p.username,
    fullName: p.fullName,
    biography: p.biography,
    followers: p.followers,
    following: p.following,
    postsCount: p.postsCount,
    website: p.externalUrl,
    recentCaptions: (p.latestPosts || []).filter((x) => x.caption).slice(0, 12).map((x) => x.caption),
    score: payload.score,
  };
  const prompt = `You are InstaGrade, an Instagram improvement coach. Answer the user's request directly and practically using only the observed profile context below. Do not claim to inspect an image's visual details unless the user supplied them. The user wants a useful answer, not a long explanation. Return plain text, no JSON.\n\nUser request: ${requestText}\n\nProfile context:\n${JSON.stringify(context, null, 2)}`;
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }] }),
    cache: "no-store",
  });
  if (!response.ok) {
    const message = await response.text();
    throw new Error(`Gemini request failed (${response.status}): ${message.slice(0, 220)}`);
  }
  const body = await response.json();
  const text = body?.candidates?.[0]?.content?.parts?.map((part: { text?: string }) => part.text || "").join("") || "";
  if (!text.trim()) throw new Error("Gemini returned an empty response.");
  return text.trim();
}
