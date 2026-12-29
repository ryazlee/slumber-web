export type StageSegment = {
  type: 'CORE' | 'DEEP' | 'REM' | 'AWAKE' | 'ASLEEP';
  minutes: number;
};

export type Vibe = 'CHARGED' | 'SOLID' | 'MEH' | 'DRAGGING' | 'ZOMBIE';

export type DreamMood = 'NIGHTMARE' | 'WEIRD' | 'NEUTRAL' | 'GOOD' | 'VIVID';

export type SleepSessionData = {
  bedtime: string;
  wakeTime: string;
  asleepMinutes: number;
  inBedMinutes: number;
  coreMinutes: number;
  deepMinutes: number;
  remMinutes: number;
  awakeMinutes: number;
  awakeEvents: number;
  segments: StageSegment[];
};

export type SleepBuddyStatus = 'pending' | 'accepted' | 'declined';

export type SleepBuddyProfile = {
  userId: string;
  username: string;
  avatarUrl?: string;
  userRoles?: string[];
};

export type SleepBuddyTag = SleepBuddyProfile & {
  status: SleepBuddyStatus;
};

export type SleepPost = {
  id: string;
  userId: string;
  username: string;
  avatarUrl?: string;
  userRoles?: string[];
  isPremium?: boolean;
  title: string;
  sleepDate: string;
  bedtime: string;
  wakeTime: string;
  asleepMinutes: number;
  inBedMinutes: number;
  coreMinutes: number;
  deepMinutes: number;
  remMinutes: number;
  awakeMinutes: number;
  awakeEvents: number;
  stageSegments: StageSegment[];
  sessionBreakdown?: SleepSessionData[];
  vibe?: Vibe;
  photoUrls?: string[];
  photoThumbUrls?: string[];
  locationLabel?: string;
  tags: string[];
  dreamLog?: string;
  dreamMood?: DreamMood;
  blurDream: boolean;
  notes?: string;
  isPrivate: boolean;
  kudosCount: number;
  hasKudoed: boolean;
  commentCount: number;
  isPR: boolean;
  prTypes?: string[];
  /** Rolling 30-day record types (window ends on sleepDate). */
  recentPrTypes?: string[];
  /** Wearable nights by this author in the trailing 30 days ending on sleepDate. */
  recentWindowPostCount?: number;
  /** Lifetime wearable (non-custom) nights by this author — gates all-time PR chips. */
  authorWearablePostCount?: number;
  createdAt: string;
  sourceDevice: string;
  isCustom?: boolean;
  sessionKind?: 'overnight' | 'nap' | 'manual';
  sessionKindOverridden?: boolean;
  sessionStartedAt?: string;
  sessionEndedAt?: string;
  splitFromPostId?: string;
  /** ISO time the user marked lights out. */
  lightsOutAt?: string;
  /** Seconds from `lightsOutAt` until wearable sleep onset. Zero is a real value. */
  sleepLatencySeconds?: number;
  /** Accepted sleep buddies — visible on feed/detail for viewers. */
  sleepBuddies?: SleepBuddyProfile[];
  /** Author-only: all non-declined tags including pending. */
  sleepBuddyTags?: SleepBuddyTag[];
};

export type WebProfile = {
  id: string;
  username: string;
  avatarUrl?: string;
  /** `profiles.created_at`. Set for a just-created account so the page refetches. */
  joinedAt?: string;
  userRoles?: string[];
  isPremium?: boolean;
  friendsCount: number;
  postsCount: number;
  streak: number;
  longestStreak: number;
  avgAsleepMinutes: number;
  sleepGoalMinutes: number;
  challengeRecord: { wins: number; losses: number; ties: number };
  isOwnProfile: boolean;
  friendStatus: 'none' | 'request_sent' | 'request_received' | 'friends';
};

export type ChallengeStatus =
  | 'pending'
  | 'active'
  | 'pending_completion'
  | 'completed'
  | 'declined'
  | 'cancelled';

export type ChallengeParticipant = {
  userId: string;
  username: string;
  avatarUrl?: string;
  userRoles?: string[];
  inviteStatus: 'pending' | 'accepted' | 'declined' | 'left';
  role: 'creator' | 'participant';
  referredBy?: string | null;
  drawingIneligibleAt?: string | null;
  drawingAlternateEntry?: boolean;
  drawingAlternateEntries?: number;
};

export type Comment = {
  id: string;
  postId: string;
  userId: string;
  username: string;
  avatarUrl?: string;
  userRoles?: string[];
  text: string;
  createdAt: string;
  likeCount: number;
  hasLiked: boolean;
  isEdited: boolean;
  /** Optimistic comment still posting to the server. */
  pending?: boolean;
};

/** Polymorphic message-board entity (challenge race, sleep club, or regional community). */
export type BoardEntityType = 'challenge' | 'club' | 'community';

/** Flat board message. Heart likes match comment likes. */
export type BoardMessage = {
  id: string;
  entityType: BoardEntityType;
  entityId: string;
  userId: string;
  username: string;
  avatarUrl?: string;
  userRoles?: string[];
  text: string;
  createdAt: string;
  likeCount?: number;
  hasLiked?: boolean;
  isEdited?: boolean;
  pending?: boolean;
};

export type KudosUser = {
  id: string;
  username: string;
  avatarUrl?: string;
  userRoles?: string[];
  createdAt: string;
};

export type Challenge = {
  id: string;
  creatorId: string;
  title: string | null;
  description?: string | null;
  isGroup: boolean;
  goalMinutes: number;
  noExpiration: boolean;
  status: ChallengeStatus;
  createdAt: string;
  startedAt: string | null;
  expiresAt: string | null;
  goalReachedAt: string | null;
  goalReachedBy: string | null;
  graceEndsAt: string | null;
  winnerId: string | null;
  hostedBy?: 'user' | 'slumber';
  isDrawing?: boolean;
  drawingReferrals?: boolean;
  drawingEntryConfig?: Array<{
    kind: 'goal' | 'referral';
    enabled: boolean;
    entries: number;
    max: number;
  }> | null;
  prizeSponsorName?: string | null;
  prizeName?: string | null;
  prizeUrl?: string | null;
  prizeLogoUrl?: string | null;
  prizeImageUrl?: string | null;
  prizeExtraUrls?: string[] | null;
  officialRules?: string | null;
  officialRulesUrl?: string | null;
  drawingReferralCounts?: Record<string, { signups: number; qualified: number }>;
  participants: ChallengeParticipant[];
};

export type ChallengeProgress = {
  userId: string;
  username: string;
  avatarUrl?: string;
  accruedMinutes: number;
  goalMinutes: number;
  nightsLogged: number;
  expiresAt: string | null;
  /** Per-session minutes from the progress RPC. Hours only — not the post. */
  entryMinutes?: number[];
};

export type ChallengeContributionPost = {
  postId: string;
  userId: string;
  username: string;
  avatarUrl?: string;
  sleepDate: string;
  asleepMinutes: number;
  title: string;
  bedtime: string | null;
  wakeTime: string | null;
  createdAt: string;
  isPrivate: boolean;
  sessionKind?: 'overnight' | 'nap' | 'manual';
};

export type ClubRole = 'owner' | 'admin' | 'member';
export type ClubInviteStatus = 'pending' | 'accepted' | 'declined' | 'left';

export type WebSearchUser = {
  id: string;
  username: string;
  avatarUrl?: string;
  userRoles?: string[];
  friendStatus: 'none' | 'request_sent' | 'request_received' | 'friends';
  isOwnProfile: boolean;
};

export type WebFriend = {
  id: string;
  username: string;
  avatarUrl?: string;
  userRoles?: string[];
  friendsSince: string;
};

export type WebFriendRequest = {
  requesterId: string;
  username: string;
  avatarUrl?: string;
  userRoles?: string[];
  requestedAt: string;
};

export type WebClub = {
  id: string;
  name: string;
  emoji: string | null;
  description: string | null;
  memberCount: number;
  myRole: ClubRole;
  myInviteStatus: ClubInviteStatus;
};

export type WebClubMember = {
  userId: string;
  username: string;
  avatarUrl?: string;
  role: ClubRole;
  inviteStatus: ClubInviteStatus;
};
