import type { AccountTypeId, GoalId } from "./data";
import type { InstagramProfile, ScoreCategory, ScoreResult, AuditSignals } from "./types";

// Re-export these shared result types for legacy modules that import them from scoring.ts.
export type { ScoreCategory, ScoreResult, AuditSignals } from "./types";

function clamp(n: number) { return Math.max(0, Math.min(100, Math.round(n))); }

const weights: Record<AccountTypeId, Record<string, number>> = {
  personal: { identity: 0.18, bio: 0.15, visual: 0.16, content: 0.16, captions: 0.12, trust: 0.12, action: 0.11 },
  creator: { identity: 0.15, bio: 0.18, visual: 0.14, content: 0.20, captions: 0.14, trust: 0.08, action: 0.11 },
  educator: { identity: 0.14, bio: 0.22, visual: 0.10, content: 0.18, captions: 0.12, trust: 0.14, action: 0.10 },
  business: { identity: 0.10, bio: 0.20, visual: 0.12, content: 0.15, captions: 0.10, trust: 0.16, action: 0.17 },
  portfolio: { identity: 0.13, bio: 0.15, visual: 0.16, content: 0.25, captions: 0.10, trust: 0.11, action: 0.10 },
  influencer: { identity: 0.16, bio: 0.17, visual: 0.16, content: 0.18, captions: 0.13, trust: 0.09, action: 0.11 },
  freelancer: { identity: 0.13, bio: 0.23, visual: 0.11, content: 0.15, captions: 0.11, trust: 0.12, action: 0.15 },
  aesthetic: { identity: 0.12, bio: 0.10, visual: 0.30, content: 0.22, captions: 0.10, trust: 0.08, action: 0.08 },
};

const goalBoost: Record<GoalId, Partial<Record<string, number>>> = {
  professional: { bio: 4, trust: 3, identity: 2 },
  attractive: { visual: 6, content: 2 },
  trustworthy: { trust: 7, bio: 3 },
  growth: { content: 5, captions: 4, action: 3 },
  branding: { identity: 5, bio: 4, visual: 3 },
  conversion: { action: 8, bio: 5, trust: 4 },
  community: { captions: 4, content: 4, action: 4 },
};

function scoreIdentity(profile: InstagramProfile) {
  let s = 40;
  if (profile.username) s += 20;
  if (profile.fullName) s += 20;
  if (profile.verified) s += 5;
  if (profile.businessCategory) s += 5;
  return clamp(s);
}

function scoreBio(profile: InstagramProfile) {
  const bio = profile.biography?.trim() || "";
  if (!bio) return 25;
  let s = 38;
  if (bio.length >= 35) s += 15;
  if (bio.length >= 75) s += 8;
  if (/\b(teach|help|build|create|design|coach|learn|service|shop|book|work|contact|dm|email|link|course)\b/i.test(bio)) s += 15;
  if (/\b(ai|python|coding|tech|fitness|travel|fashion|photo|business|marketing|education)\b/i.test(bio)) s += 10;
  if (/https?:\/\/|www\.|@/i.test(bio)) s += 4;
  return clamp(s);
}

function scoreVisual(profile: InstagramProfile) {
  return profile.profilePicUrl || profile.profilePicUrlHD ? 72 : 28;
}

function scoreContent(profile: InstagramProfile) {
  const posts = profile.latestPosts || [];
  if (!posts.length) return 30;
  const media = posts.filter((p) => p.displayUrl).length;
  const captioned = posts.filter((p) => p.caption?.trim()).length;
  return clamp(45 + Math.min(30, media * 2) + Math.min(25, captioned * 2));
}

function scoreCaptions(profile: InstagramProfile) {
  const posts = (profile.latestPosts || []).filter((p) => p.caption?.trim());
  if (!posts.length) return null;
  const specific = posts.filter((p) => (p.caption || "").length >= 45).length;
  const hooks = posts.filter((p) => /\?|how|why|today|here's|story|lesson|3 |5 |tip/i.test(p.caption || "")).length;
  return clamp(35 + specific * 3 + hooks * 4);
}

function scoreTrust(profile: InstagramProfile) {
  let s = 35;
  if (profile.fullName) s += 15;
  if (profile.biography) s += 15;
  if (profile.externalUrl) s += 15;
  if (profile.verified) s += 10;
  if (profile.isProfessional) s += 5;
  if (profile.followers != null) s += 5;
  return clamp(s);
}

function scoreAction(profile: InstagramProfile) {
  let s = 35;
  if (profile.externalUrl) s += 35;
  if (/\b(dm|email|book|shop|join|learn|contact|work with)\b/i.test(profile.biography || "")) s += 25;
  if (profile.isBusiness || profile.isProfessional) s += 5;
  return clamp(s);
}

export function buildSignals(profile: InstagramProfile): AuditSignals {
  return {
    hasWebsite: Boolean(profile.externalUrl),
    hasBio: Boolean(profile.biography?.trim()),
    hasName: Boolean(profile.fullName?.trim()),
    hasProfilePhoto: Boolean(profile.profilePicUrl || profile.profilePicUrlHD),
    captionsAnalyzed: (profile.latestPosts || []).filter((p) => p.caption?.trim()).length,
    mediaReturned: (profile.latestPosts || []).length,
    highlightsAvailable: false,
    followerCountAvailable: profile.followers != null,
    followingCountAvailable: profile.following != null,
    postCountAvailable: profile.postsCount != null,
    publicAccount: profile.isPrivate !== true,
  };
}

export function scoreProfile(profile: InstagramProfile, accountType: AccountTypeId, goal: GoalId): { score: ScoreResult; signals: AuditSignals } {
  const signals = buildSignals(profile);
  const captionScore = scoreCaptions(profile);
  const raw: Array<ScoreCategory & { key: keyof typeof weights["creator"] }> = [
    { key: "identity", label: "Username & name", score: scoreIdentity(profile), priority: "low", note: "Your identity fields provide a recognition layer.", observed: true },
    { key: "bio", label: "Bio clarity", score: scoreBio(profile), priority: "low", note: "The bio should quickly communicate who you help, what you do or what someone gets here.", observed: true },
    { key: "visual", label: "Profile picture", score: scoreVisual(profile), priority: "low", note: "Profile-picture quality is judged only from whether a usable image was returned; visual style itself needs image inspection.", observed: true },
    { key: "content", label: "Content coverage", score: scoreContent(profile), priority: "low", note: "We use the returned public media/caption sample only; this is not a full visual-grid judgement.", observed: signals.mediaReturned > 0 },
    { key: "captions", label: "Caption strength", score: captionScore ?? 0, priority: captionScore == null ? "low" : "low", note: captionScore == null ? "No public caption sample was returned, so this section is unobserved." : "Captions are scored for specificity and useful hooks in the returned sample.", observed: captionScore != null },
    { key: "trust", label: "Profile trust", score: scoreTrust(profile), priority: "low", note: "Trust signals include name, bio, website, verification and professional metadata when observed.", observed: true },
    { key: "action", label: "Visitor next step", score: scoreAction(profile), priority: "low", note: "A clear next action makes it easier for profile visitors to know what to do next.", observed: true },
  ];

  const w = weights[accountType];
  const boosts = goalBoost[goal];
  const observed = raw.filter((item) => item.observed);
  let totalWeight = 0;
  let weighted = 0;
  for (const item of observed) {
    const baseWeight = w[item.key as keyof typeof w] || 0;
    totalWeight += baseWeight;
    weighted += item.score * baseWeight;
  }
  let overall = totalWeight ? weighted / totalWeight : 50;
  overall += Object.entries(boosts).reduce((sum, [key, boost]) => {
    const item = raw.find((x) => x.key === key);
    return sum + (item ? (boost || 0) * (item.observed ? 0.4 : 0) : 0);
  }, 0);
  overall = clamp(overall);

  for (const item of raw) {
    item.priority = !item.observed ? "low" : item.score < 55 ? "high" : item.score < 72 ? "medium" : "low";
    if (item.key === "captions" && !item.observed) item.priority = "low";
  }

  const priority = [...raw].filter((x) => x.observed).sort((a, b) => a.score - b.score)[0] || raw[0];
  const recommendations: Record<string, string> = {
    identity: "Make the visible name and username reinforce the same niche or identity.",
    bio: "Rewrite the first two lines around who you are, what you offer and a clear next step.",
    visual: "Use a high-clarity profile photo that matches the role you want visitors to perceive.",
    content: "Build a more obvious content promise and repeatable content themes.",
    captions: "Use more specific hooks, useful details and a deliberate next step in captions.",
    trust: "Add stronger trust signals such as clear positioning, proof and a relevant link.",
    action: "Give visitors one obvious next action: DM, book, learn, shop or visit.",
  };
  const titles: Record<string, string> = {
    identity: "Clarify the profile identity.",
    bio: "Make the bio explain the account faster.",
    visual: "Strengthen the profile picture direction.",
    content: "Tighten the content promise.",
    captions: "Make captions more specific.",
    trust: "Add clearer trust signals.",
    action: "Give visitors a clearer next step.",
  };

  const quickWins = raw.filter((x) => x.observed && x.score < 72).sort((a, b) => a.score - b.score).slice(0, 3).map((x) => recommendations[x.key]);
  if (!quickWins.length) quickWins.push("Keep the strongest sections consistent as the account grows.");

  return {
    score: {
      overall,
      categories: raw.map(({ key, label, score, priority, note, observed }) => ({ key, label, score, priority, note, observed })),
      highestPriority: {
        title: titles[priority.key] || "Improve the clearest weak point.",
        body: priority.note,
        recommendation: recommendations[priority.key] || "Focus on the lowest observed category first.",
      },
      quickWins,
    },
    signals,
  };
}

// Backward-compatibility bridge for the older live-scoring module.
// Keeps the existing V8 scoreProfile engine while supporting the legacy
// analyzeProfile(ProfileInput, accountType, goals[]) call signature.
export type ProfileInput = {
  username: string;
  name: string;
  bio: string;
  website: string;
  highlights: string[];
  captions: string[];
  hasProfilePhoto: boolean;
  photoBackground: "simple" | "busy" | "unknown";
  highlightsAvailable?: boolean;
};

const compatibilityGoalIds: GoalId[] = [
  "professional",
  "attractive",
  "trustworthy",
  "growth",
  "branding",
  "conversion",
  "community",
];

function toGoalId(value: string | undefined): GoalId {
  return compatibilityGoalIds.includes(value as GoalId) ? (value as GoalId) : "professional";
}

export function analyzeProfile(
  input: ProfileInput,
  accountType: AccountTypeId,
  goals: string[] = [],
): ScoreResult {
  const latestPosts = input.captions.map((caption, index) => ({
    id: `compat-${index}`,
    caption,
  }));

  const profile = {
    username: input.username,
    fullName: input.name,
    biography: input.bio,
    externalUrl: input.website,
    profilePicUrl: input.hasProfilePhoto ? "compatibility-placeholder" : undefined,
    profilePicUrlHD: input.hasProfilePhoto ? "compatibility-placeholder" : undefined,
    latestPosts,
    isPrivate: false,
  };

  return scoreProfile(profile, accountType, toGoalId(goals[0])).score;
}
