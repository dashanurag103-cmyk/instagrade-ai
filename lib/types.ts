import type { AccountTypeId, GoalId } from "./data";

export type InstagramPost = {
  id?: string;
  caption?: string;
  displayUrl?: string;
  thumbnailUrl?: string;
  imageUrl?: string;
  type?: string;
  timestamp?: string;
  likesCount?: number;
  commentsCount?: number;
};

export type InstagramProfile = {
  username: string;
  fullName?: string;
  biography?: string;
  profilePicUrl?: string;
  profilePicUrlHD?: string;
  followers?: number;
  following?: number;
  postsCount?: number;
  isPrivate?: boolean;
  verified?: boolean;
  isBusiness?: boolean;
  isProfessional?: boolean;
  businessCategory?: string;
  externalUrl?: string;
  latestPosts?: InstagramPost[];
};

export type ScoreCategory = {
  key: string;
  label: string;
  score: number;
  priority: "low" | "medium" | "high";
  note: string;
  observed: boolean;
};

export type ScoreResult = {
  overall: number;
  categories: ScoreCategory[];
  highestPriority: { title: string; body: string; recommendation: string };
  quickWins: string[];
};

export type AuditSignals = {
  hasWebsite: boolean;
  hasBio: boolean;
  hasName: boolean;
  hasProfilePhoto: boolean;
  captionsAnalyzed: number;
  mediaReturned: number;
  highlightsAvailable: boolean;
  followerCountAvailable: boolean;
  followingCountAvailable: boolean;
  postCountAvailable: boolean;
  publicAccount: boolean;
};

export type LiveAuditPayload = {
  profile: InstagramProfile;
  score: ScoreResult;
  signals: AuditSignals;
  accountType: AccountTypeId;
  goal: GoalId;
};
