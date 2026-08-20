import type { InstagramProfile, InstagramPost } from "./types";

const BASE = "https://api.apify.com/v2";

function token() {
  const value = process.env.APIFY_API_TOKEN;
  if (!value) throw new Error("Apify is not configured on this server.");
  return value;
}

function actorId() {
  return process.env.APIFY_ACTOR_ID || "apify~instagram-profile-scraper";
}

function usernameFromInput(input: string) {
  let value = input.trim();
  if (!value) throw new Error("Please enter an Instagram username or profile URL.");
  if (!/^https?:\/\//i.test(value) && !value.includes("/")) {
    return value.replace(/^@/, "").trim();
  }
  try {
    const url = /^https?:\/\//i.test(value) ? new URL(value) : new URL(`https://${value}`);
    const host = url.hostname.toLowerCase();
    if (host !== "instagram.com" && host !== "www.instagram.com") {
      throw new Error("Please enter a valid Instagram username or public profile URL.");
    }
    const parts = url.pathname.split("/").filter(Boolean);
    const disallowed = new Set(["p", "reel", "reels", "stories", "tv", "explore", "accounts", "direct"]);
    const candidate = parts[0]?.replace(/^@/, "");
    if (!candidate || disallowed.has(candidate.toLowerCase())) {
      throw new Error("Please enter an Instagram profile URL, not a post or reel URL.");
    }
    return candidate;
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("Please ")) throw error;
    throw new Error("Please enter a valid Instagram username or public profile URL.");
  }
}

async function apifyFetch(path: string, init?: RequestInit) {
  const response = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token()}`,
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
    cache: "no-store",
  });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Apify request failed (${response.status}): ${text.slice(0, 300)}`);
  }
  return response;
}

export async function startProfileRun(input: string) {
  const username = usernameFromInput(input);
  const response = await apifyFetch(`/acts/${encodeURIComponent(actorId()).replace(/%7E/g, "~")}/runs`, {
    method: "POST",
    body: JSON.stringify({ usernames: [username] }),
  });
  const body = await response.json();
  const runId = body?.data?.id;
  const datasetId = body?.data?.defaultDatasetId;
  if (!runId) throw new Error("Apify started but did not return a run ID.");
  return { runId: String(runId), datasetId: datasetId ? String(datasetId) : undefined, username };
}

export async function getRunStatus(runId: string) {
  const response = await apifyFetch(`/actor-runs/${encodeURIComponent(runId)}`);
  const body = await response.json();
  const data = body?.data;
  return {
    id: String(data?.id ?? runId),
    status: String(data?.status ?? "UNKNOWN"),
    datasetId: data?.defaultDatasetId ? String(data.defaultDatasetId) : undefined,
    startedAt: data?.startedAt,
    finishedAt: data?.finishedAt,
  };
}

export async function getDatasetItems(datasetId: string) {
  const response = await apifyFetch(`/datasets/${encodeURIComponent(datasetId)}/items?format=json&clean=true&limit=10`, {
    method: "GET",
  });
  return (await response.json()) as unknown[];
}

function asNumber(value: unknown) {
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) ? number : undefined;
}

function firstString(obj: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const value = obj[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return undefined;
}

function firstBoolean(obj: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    if (typeof obj[key] === "boolean") return obj[key] as boolean;
  }
  return undefined;
}

function firstArray(obj: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    if (Array.isArray(obj[key])) return obj[key] as unknown[];
  }
  return [];
}

export function normalizeProfile(raw: unknown, fallbackUsername: string): InstagramProfile {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const postsRaw = firstArray(obj, ["latestPosts", "recentPosts", "posts", "latest_posts"]);
  const latestPosts: InstagramPost[] = postsRaw
    .map((item) => {
      const p = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
      return {
        id: firstString(p, ["id", "shortCode", "shortcode"]),
        caption: firstString(p, ["caption", "text", "description"]),
        displayUrl: firstString(p, ["displayUrl", "display_url", "imageUrl", "mediaUrl", "thumbnailUrl", "url"]),
        thumbnailUrl: firstString(p, ["thumbnailUrl", "thumbnail_url", "displayUrl", "display_url"]),
        imageUrl: firstString(p, ["imageUrl", "image_url", "displayUrl", "display_url"]),
        type: firstString(p, ["type", "mediaType"]),
        timestamp: firstString(p, ["timestamp", "takenAt", "taken_at"]),
        likesCount: asNumber(p.likesCount ?? p.likes),
        commentsCount: asNumber(p.commentsCount ?? p.comments),
      };
    })
    .filter((p) => p.caption || p.displayUrl)
    .slice(0, 20);

  return {
    username: firstString(obj, ["username", "userName", "handle"]) || fallbackUsername,
    fullName: firstString(obj, ["fullName", "full_name", "name", "displayName"]),
    biography: firstString(obj, ["biography", "bio", "biographyText"]),
    profilePicUrl: firstString(obj, ["profilePicUrl", "profilePicUrlHD", "profilePicture", "profileImageUrl"]),
    profilePicUrlHD: firstString(obj, ["profilePicUrlHD", "profilePicUrl"]),
    followers: asNumber(obj.followers ?? obj.followersCount ?? obj.followers_count),
    following: asNumber(obj.following ?? obj.followingCount ?? obj.following_count),
    postsCount: asNumber(obj.postsCount ?? obj.posts_count ?? obj.mediaCount),
    isPrivate: firstBoolean(obj, ["private", "isPrivate"]),
    verified: firstBoolean(obj, ["verified", "isVerified"]),
    isBusiness: firstBoolean(obj, ["isBusiness"]),
    isProfessional: firstBoolean(obj, ["isBusiness"]) ?? firstBoolean(obj, ["isProfessional"]),
    businessCategory: firstString(obj, ["businessCategory", "categoryName", "category"]),
    externalUrl: firstString(obj, ["externalUrl", "website", "external_url"]),
    latestPosts,
  };
}

export async function getProfileResult(datasetId: string, fallbackUsername: string) {
  const items = await getDatasetItems(datasetId);
  if (!items.length) throw new Error("No profile data was returned. The account may be private, unavailable, or the provider returned no public result.");
  return normalizeProfile(items[0], fallbackUsername);
}

export { usernameFromInput };
