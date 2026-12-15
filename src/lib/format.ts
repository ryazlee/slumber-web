const AVATAR_COLORS = ['#8B5CF6', '#0891B2', '#EC4899', '#34C759', '#7b3fa0', '#F59E0B', '#6366F1'];

/** Deterministic initials color — pass **username** (same seed as the app). */
export function avatarColorFromName(username: string): string {
  let hash = 0;
  for (let i = 0; i < username.length; i++) {
    hash = (hash << 5) - hash + username.charCodeAt(i);
    hash |= 0;
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

export const formatMins = (mins: number): string => {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
};

/** Clock with seconds, e.g. "11:12:08 PM". Locked to en-US like bedtime labels. */
export const formatClockTimeWithSeconds = (date: Date): string =>
  date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });

/** Hours, minutes, and seconds. Zero hour or minute parts are omitted. */
export const formatDurationSeconds = (totalSeconds: number): string => {
  const seconds = Math.max(0, Math.round(totalSeconds));
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const parts: string[] = [];
  if (h > 0) parts.push(`${h}h`);
  if (m > 0) parts.push(`${m}m`);
  if (s > 0 || parts.length === 0) parts.push(`${s}s`);
  return parts.join(' ');
};

export const formatPct = (pct: number): string => {
  const rounded = Math.round(pct * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded}%` : `${rounded.toFixed(1)}%`;
};

export const formatSleepDate = (dateISO: string): string => {
  const [year, month, day] = dateISO.split('-').map(Number);
  const d = new Date(year, month - 1, day);
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
};

export function pluralize(count: number, singular: string, plural = `${singular}s`) {
  return count === 1 ? singular : plural;
}

export function pluralCount(count: number, singular: string, plural = `${singular}s`) {
  return `${count} ${pluralize(count, singular, plural)}`;
}

export const goalHours = (minutes: number): string => `${minutes / 60}h`;

export function formatAdminChallengeTitle(row: {
  title?: string | null;
  club_name?: string | null;
  club_emoji?: string | null;
  is_group?: boolean;
  goal_minutes: number;
  creator_username?: string;
}): string {
  const title = row.title?.trim();
  if (title) return title;
  if (row.club_name) {
    return `${row.club_emoji ? `${row.club_emoji} ` : ''}${row.club_name}`;
  }
  const hours = `${Math.round(row.goal_minutes / 60)}h`;
  if (row.is_group === true) return `Group · ${hours}`;
  if (row.is_group === false) return `1v1 · ${hours}`;
  return row.creator_username ? `${hours} · @${row.creator_username}` : `${hours} race`;
}

export function formatChallengeStatus(status: string): string {
  switch (status) {
    case 'pending': return 'Pending';
    case 'active': return 'Active';
    case 'pending_completion': return 'Finalizing';
    case 'completed': return 'Completed';
    case 'declined': return 'Declined';
    case 'cancelled': return 'Cancelled';
    default: return status;
  }
}

/** Live banner: `{prefix}{countdown}{suffix}` e.g. "Finalizing — 2h 15m left". */
export const PENDING_COMPLETION_BANNER_PREFIX = 'Finalizing — ';
/** When another racer hit the goal hours (not necessarily the winner). */
export const PENDING_COMPLETION_BANNER_PREFIX_GOAL_HIT = 'Goal hit — ';
export const PENDING_COMPLETION_BANNER_SUFFIX = ' left';
export const PENDING_COMPLETION_TOOLTIP =
  'Post wearable nights before the timer ends. Missing nights count as zero.';

export function formatChallengeRaceType(challenge: {
  isGroup: boolean;
  goalMinutes: number;
  noExpiration: boolean;
}): string {
  const kind = challenge.isGroup ? 'Group' : '1v1';
  const goal = `${goalHours(challenge.goalMinutes)} goal`;
  const duration = challenge.noExpiration ? 'No expiry' : 'Timed';
  return `${kind} · ${goal} · ${duration}`;
}

export const formatChallengeRecord = (wins: number, losses: number, ties?: number): string =>
  `${wins} – ${losses}${ties !== undefined && ties !== 0 ? ` – ${ties}` : ''}`;

export const timeAgo = (isoString: string): string => {
  const diffMs = Date.now() - new Date(isoString).getTime();
  const diffMins = Math.floor(diffMs / 60_000);
  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
};

/** "Not started yet" / "Starts Oct 21" / "Began Oct 21". */
export function challengeStartLabel(
  startedAt: string | null,
  officiallyStarted?: boolean,
): string {
  if (!startedAt) return 'Not started yet';
  const startMs = new Date(startedAt).getTime();
  if (Number.isNaN(startMs)) return 'Not started yet';
  const when = new Date(startedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const started = officiallyStarted ?? startMs <= Date.now();
  return started ? `Began ${when}` : `Starts ${when}`;
}

export function formatChallengeStartDate(
  startedAt: string | null,
  fallback?: string | null,
): string {
  const iso = startedAt ?? fallback;
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function toLocalDateISO(d: Date): string {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
}

