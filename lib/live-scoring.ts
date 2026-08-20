import type { AccountTypeId } from './data';
import type { InstagramProfile } from './instagram';
import { analyzeProfile, type ScoreResult, type ProfileInput } from './scoring';

function inferPhotoBackground(): ProfileInput['photoBackground'] {
  // Meta gives us the picture URL, not a reliable semantic background classification.
  // Keep this unknown instead of pretending we have vision analysis.
  return 'unknown';
}

export function profileToScoringInput(profile: InstagramProfile): ProfileInput {
  return {
    username: profile.username,
    name: profile.name || '',
    bio: profile.biography || '',
    website: profile.website || '',
    highlights: [],
    captions: profile.media.map((item) => item.caption || '').filter(Boolean),
    hasProfilePhoto: Boolean(profile.profile_picture_url),
    photoBackground: inferPhotoBackground(),
    highlightsAvailable: false,
  };
}

export function analyzeLiveProfile(profile: InstagramProfile, accountType: AccountTypeId, goals: string[]): ScoreResult {
  return analyzeProfile(profileToScoringInput(profile), accountType, goals);
}

export function buildLiveSignals(profile: InstagramProfile) {
  const media = profile.media;
  return {
    hasWebsite: Boolean(profile.website),
    hasBio: Boolean(profile.biography),
    hasName: Boolean(profile.name),
    hasProfilePhoto: Boolean(profile.profile_picture_url),
    captionsAnalyzed: media.filter((item) => item.caption).length,
    mediaReturned: media.length,
    highlightsAvailable: false,
    followerCountAvailable: Number.isFinite(profile.followers_count),
    audienceSize: profile.followers_count ?? null,
  };
}
