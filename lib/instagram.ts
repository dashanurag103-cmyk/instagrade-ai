export type InstagramMedia = {
  id?: string;
  caption?: string;
  media_type?: string;
  permalink?: string;
  timestamp?: string;
  like_count?: number;
  comments_count?: number;
  view_count?: number;
};

export type InstagramProfile = {
  id: string;
  username: string;
  name?: string;
  biography?: string;
  website?: string;
  profile_picture_url?: string;
  followers_count?: number;
  follows_count?: number;
  media_count?: number;
  media: InstagramMedia[];
  is_private?: boolean;
  is_verified?: boolean;
  is_business?: boolean;
  is_professional?: boolean;
  source: 'apify' | 'meta_business_discovery';
};

export class InstagramLookupError extends Error {
  code: 'NOT_CONFIGURED' | 'NOT_FOUND' | 'UNAVAILABLE' | 'UPSTREAM';
  constructor(code: InstagramLookupError['code'], message: string) {
    super(message);
    this.name = 'InstagramLookupError';
    this.code = code;
  }
}

function normalizeUsername(input: string) {
  const value = input.trim();
  if (!value) return '';
  try {
    const normalized = value.startsWith('http') ? value : `https://${value}`;
    const parsed = new URL(normalized);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'instagram.com') {
      return (parsed.pathname.split('/').filter(Boolean)[0] || '').replace(/^@/, '');
    }
  } catch {
    // fall through to handle @username and bare username
  }
  return value.replace(/^@/, '').split(/[/?#]/)[0].trim();
}

export function validateUsername(input: string) {
  const username = normalizeUsername(input);
  if (!/^[A-Za-z0-9._]{1,30}$/.test(username)) return '';
  return username;
}

function firstNumber(...values: unknown[]) {
  for (const value of values) {
    const number = typeof value === 'number' ? value : Number(value);
    if (Number.isFinite(number)) return number;
  }
  return undefined;
}

function firstString(...values: unknown[]) {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return undefined;
}

function normalizeMedia(raw: any, index: number): InstagramMedia | null {
  if (!raw || typeof raw !== 'object') return null;
  const caption = firstString(raw.caption, raw.text, raw.description);
  const permalink = firstString(raw.permalink, raw.url, raw.inputUrl);
  const timestamp = firstString(raw.timestamp, raw.takenAt, raw.date);
  return {
    id: firstString(raw.id, raw.shortCode, raw.shortcode) || `media-${index}`,
    caption,
    media_type: firstString(raw.mediaType, raw.type, raw.media_type),
    permalink,
    timestamp,
    like_count: firstNumber(raw.likeCount, raw.likesCount, raw.likes, raw.like_count),
    comments_count: firstNumber(raw.commentCount, raw.commentsCount, raw.comments, raw.comments_count),
    view_count: firstNumber(raw.viewCount, raw.videoViewCount, raw.views, raw.view_count),
  };
}

function normalizeApifyItem(item: any): InstagramProfile {
  const mediaRaw =
    item?.latestPosts ||
    item?.latest_posts ||
    item?.recentPosts ||
    item?.recent_posts ||
    item?.posts ||
    item?.media ||
    [];

  const media = Array.isArray(mediaRaw)
    ? mediaRaw.map(normalizeMedia).filter(Boolean) as InstagramMedia[]
    : [];

  const username = firstString(item?.username, item?.handle);
  if (!username) {
    throw new InstagramLookupError('NOT_FOUND', 'That Instagram profile could not be found. Please provide a public profile.');
  }

  const isPrivate = Boolean(item?.isPrivate ?? item?.is_private);
  if (isPrivate) {
    throw new InstagramLookupError('UNAVAILABLE', 'This Instagram account is private. Please provide a public Instagram account.');
  }

  return {
    id: String(item?.id || username),
    username,
    name: firstString(item?.fullName, item?.name, item?.full_name),
    biography: firstString(item?.biography, item?.bio),
    website: firstString(item?.externalUrl, item?.external_url, item?.website, item?.url),
    profile_picture_url: firstString(item?.profilePicUrlHD, item?.profilePicUrl, item?.profile_picture_url),
    followers_count: firstNumber(item?.followerCount, item?.followersCount, item?.followers_count, item?.followers),
    follows_count: firstNumber(item?.followsCount, item?.followingCount, item?.follows_count, item?.following),
    media_count: firstNumber(item?.postsCount, item?.mediaCount, item?.media_count, item?.postCount),
    media,
    is_private: isPrivate,
    is_verified: Boolean(item?.isVerified ?? item?.is_verified),
    is_business: Boolean(item?.isBusinessAccount ?? item?.is_business),
    is_professional: Boolean(item?.isProfessionalAccount ?? item?.is_professional),
    source: 'apify',
  };
}

async function lookupWithApify(username: string): Promise<InstagramProfile> {
  const token = process.env.APIFY_API_TOKEN;
  if (!token) {
    throw new InstagramLookupError('NOT_CONFIGURED', 'Apify profile access is not configured yet. Add APIFY_API_TOKEN in .env.local.');
  }

  const actorId = process.env.APIFY_ACTOR_ID || 'apify~instagram-profile-scraper';
  const endpoint = `https://api.apify.com/v2/acts/${encodeURIComponent(actorId)}/run-sync-get-dataset-items?waitForFinish=120`;

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ usernames: [username] }),
      cache: 'no-store',
      signal: AbortSignal.timeout(125_000),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'TimeoutError') {
      throw new InstagramLookupError('UPSTREAM', 'Profile lookup took too long. Please try again.');
    }
    throw new InstagramLookupError('UPSTREAM', 'The public Instagram data provider could not be reached. Please try again.');
  }

  const payload = (await response.json().catch(() => null)) as any;
  if (!response.ok) {
    const message = String(payload?.error?.message || payload?.message || '').toLowerCase();
    if (response.status === 401 || response.status === 403) {
      throw new InstagramLookupError('NOT_CONFIGURED', 'The Apify token is missing, invalid, or not allowed to run this Actor.');
    }
    if (message.includes('not found') || message.includes('no result')) {
      throw new InstagramLookupError('NOT_FOUND', 'That Instagram profile could not be found. Please provide a public profile.');
    }
    throw new InstagramLookupError('UPSTREAM', 'The public Instagram data provider returned an error. Please try again.');
  }

  const items = Array.isArray(payload) ? payload : Array.isArray(payload?.data) ? payload.data : [];
  if (!items.length) {
    throw new InstagramLookupError('NOT_FOUND', 'No public profile data was returned. Please provide a public Instagram account.');
  }

  return normalizeApifyItem(items[0]);
}

async function lookupWithMeta(username: string): Promise<InstagramProfile> {
  const token = process.env.INSTAGRAM_ACCESS_TOKEN;
  const igUserId = process.env.INSTAGRAM_IG_USER_ID;
  const apiVersion = process.env.INSTAGRAM_GRAPH_VERSION || '';

  if (!token || !igUserId || !apiVersion) {
    throw new InstagramLookupError('NOT_CONFIGURED', 'No Instagram profile provider is configured yet. Add APIFY_API_TOKEN in .env.local.');
  }

  const fields = [
    `business_discovery.username(${username}){id,username,name,website,biography,profile_picture_url,followers_count,follows_count,media_count,media{id,caption,media_type,permalink,timestamp,like_count,comments_count,view_count}}`,
  ].join('');

  const url = new URL(`https://graph.facebook.com/${apiVersion}/${igUserId}`);
  url.searchParams.set('fields', fields);
  url.searchParams.set('access_token', token);

  let response: Response;
  try {
    response = await fetch(url.toString(), { cache: 'no-store' });
  } catch {
    throw new InstagramLookupError('UPSTREAM', 'Instagram could not be reached right now. Please try again.');
  }

  const payload = (await response.json().catch(() => null)) as any;
  if (!response.ok) {
    throw new InstagramLookupError('UNAVAILABLE', String(payload?.error?.message || 'The Meta Instagram API could not return this profile.'));
  }

  const profile = payload?.business_discovery;
  if (!profile?.username) throw new InstagramLookupError('NOT_FOUND', 'Profile unavailable. Please provide a public Instagram account.');

  return {
    id: String(profile.id),
    username: String(profile.username),
    name: profile.name ? String(profile.name) : undefined,
    biography: profile.biography ? String(profile.biography) : undefined,
    website: profile.website ? String(profile.website) : undefined,
    profile_picture_url: profile.profile_picture_url ? String(profile.profile_picture_url) : undefined,
    followers_count: Number.isFinite(profile.followers_count) ? Number(profile.followers_count) : undefined,
    follows_count: Number.isFinite(profile.follows_count) ? Number(profile.follows_count) : undefined,
    media_count: Number.isFinite(profile.media_count) ? Number(profile.media_count) : undefined,
    media: Array.isArray(profile.media?.data) ? profile.media.data : [],
    source: 'meta_business_discovery',
  };
}

export async function lookupProfessionalPublicProfile(usernameInput: string): Promise<InstagramProfile> {
  const username = validateUsername(usernameInput);
  if (!username) throw new InstagramLookupError('NOT_FOUND', 'Enter a valid Instagram username or profile URL.');

  if (process.env.APIFY_API_TOKEN) return lookupWithApify(username);
  if (process.env.INSTAGRAM_ACCESS_TOKEN && process.env.INSTAGRAM_IG_USER_ID && process.env.INSTAGRAM_GRAPH_VERSION) {
    return lookupWithMeta(username);
  }

  throw new InstagramLookupError('NOT_CONFIGURED', 'Public Instagram profile access is not configured yet. Add APIFY_API_TOKEN in .env.local.');
}
