import { enrichSleepPostRows, PAGE_SIZE, toPostRows, type PostRow } from './feed';
import { SLEEP_POST_FEED_SELECT } from './sleepPostSelect';
import { encodeFeedCursor, parseFeedCursor } from './sleep/feedCursor';
import { supabase } from './supabase';
import type { SleepPost } from './types';
import { estimateLaunchPlace } from './communities/estimatePlace';

export type CommunityState = {
  confirmedPlaceId: string | null;
  bannerDismissed: boolean;
  needsReconfirm: boolean;
  communityId: string | null;
  communityPlaceId: string | null;
  communityGrain: string | null;
  communityLabel: string | null;
  sharePosts: boolean;
  placeLabel: string | null;
};

export type CommunityMember = {
  userId: string;
  username: string;
  avatarUrl?: string;
  userRoles?: string[];
  sharePosts: boolean;
  friendStatus: 'none' | 'request_sent' | 'request_received' | 'friends';
};

const EMPTY_STATE: CommunityState = {
  confirmedPlaceId: null,
  bannerDismissed: false,
  needsReconfirm: false,
  communityId: null,
  communityPlaceId: null,
  communityGrain: null,
  communityLabel: null,
  sharePosts: false,
  placeLabel: null,
};

function mapState(raw: Record<string, unknown> | null): CommunityState {
  if (!raw) return { ...EMPTY_STATE };
  return {
    confirmedPlaceId: (raw.confirmedPlaceId as string | null) ?? null,
    bannerDismissed: Boolean(raw.bannerDismissed),
    needsReconfirm: Boolean(raw.needsReconfirm),
    communityId: (raw.communityId as string | null) ?? null,
    communityPlaceId: (raw.communityPlaceId as string | null) ?? null,
    communityGrain: (raw.communityGrain as string | null) ?? null,
    communityLabel: (raw.communityLabel as string | null) ?? null,
    sharePosts: Boolean(raw.sharePosts),
    placeLabel: (raw.placeLabel as string | null) ?? null,
  };
}

function parseFriendStatus(value: string | null | undefined): CommunityMember['friendStatus'] {
  if (value === 'friends' || value === 'request_sent' || value === 'request_received') return value;
  return 'none';
}

export async function fetchMyCommunityState(): Promise<CommunityState> {
  const { data, error } = await supabase.rpc('get_my_community_state');
  if (error) throw error;
  return mapState((data ?? null) as Record<string, unknown> | null);
}

export async function confirmCommunityPlace(placeId: string): Promise<CommunityState> {
  const { data, error } = await supabase.rpc('confirm_community_place', { p_place_id: placeId });
  if (error) throw error;
  return mapState((data ?? null) as Record<string, unknown> | null);
}

export async function clearCommunityPlace(): Promise<CommunityState> {
  const { data, error } = await supabase.rpc('clear_community_place');
  if (error) throw error;
  return mapState((data ?? null) as Record<string, unknown> | null);
}

export async function setCommunitySharePosts(share: boolean): Promise<CommunityState> {
  const { data, error } = await supabase.rpc('set_community_share_posts', { p_share: share });
  if (error) throw error;
  return mapState((data ?? null) as Record<string, unknown> | null);
}

export async function fetchCommunityMembers(): Promise<CommunityMember[]> {
  const { data, error } = await supabase.rpc('get_community_members');
  if (error) throw error;
  return ((data ?? []) as Array<{
    user_id: string;
    username: string;
    avatar_url: string | null;
    user_roles: string[] | null;
    share_posts: boolean;
    friend_status: string;
  }>).map((row) => ({
    userId: row.user_id,
    username: row.username,
    avatarUrl: row.avatar_url ?? undefined,
    userRoles: row.user_roles ?? undefined,
    sharePosts: Boolean(row.share_posts),
    friendStatus: parseFriendStatus(row.friend_status),
  }));
}

export async function fetchCommunityBoardUnreadCount(): Promise<number> {
  const { data, error } = await supabase.rpc('get_board_unread_message_counts');
  if (error) throw error;
  const rows = Array.isArray(data) ? data as Array<{ entity_type?: string; unread_count?: number }> : [];
  return rows.filter((row) => row.entity_type === 'community' && Number(row.unread_count ?? 0) > 0).length;
}

export async function canViewUserPosts(userId: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('can_view_user_posts', { p_user_id: userId });
  if (error) throw error;
  return Boolean(data);
}

async function fetchSleepPostsByIds(ids: string[]): Promise<SleepPost[]> {
  if (ids.length === 0) return [];
  const { data, error } = await supabase
    .from('sleep_posts')
    .select(SLEEP_POST_FEED_SELECT)
    .in('id', ids)
    .is('deleted_at', null);
  if (error) throw error;
  const rows = toPostRows(data);
  const byId = new Map(rows.map((row) => [row.id, row]));
  const ordered: PostRow[] = [];
  for (const id of ids) {
    const row = byId.get(id);
    if (row) ordered.push(row);
  }
  return enrichSleepPostRows(ordered);
}

export async function fetchCommunityFeed(cursor?: string): Promise<SleepPost[]> {
  const parsed = parseFeedCursor(cursor);
  const { data, error } = await supabase.rpc('get_community_feed_page', {
    p_cursor_sleep_date: parsed?.sleepDate ?? null,
    p_cursor_created_at: parsed?.createdAt ?? null,
    p_cursor_id: parsed?.id ?? null,
    p_limit: PAGE_SIZE,
  });
  if (error) throw error;
  const ids = Array.isArray(data)
    ? data.map((row) => (row as { id?: string }).id).filter((id): id is string => Boolean(id))
    : [];
  return fetchSleepPostsByIds(ids);
}

export function communityFeedNextCursor(posts: SleepPost[]): string | undefined {
  if (posts.length < PAGE_SIZE) return undefined;
  const last = posts[posts.length - 1];
  if (!last) return undefined;
  return encodeFeedCursor({
    sleepDate: last.sleepDate,
    createdAt: last.createdAt,
    id: last.id,
  });
}

export { estimateLaunchPlace };
