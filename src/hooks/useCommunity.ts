import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo } from 'react';
import {
  canViewUserPosts,
  clearCommunityPlace,
  communityFeedNextCursor,
  confirmCommunityPlace,
  fetchCommunityBoardUnreadCount,
  fetchCommunityFeed,
  fetchCommunityMembers,
  fetchMyCommunityState,
  setCommunitySharePosts,
  type CommunityState,
} from '../lib/community';
import { prefetchCachedImageUrls } from '../lib/imageCache';
import { patchPostInCache } from '../lib/patchPostCache';
import { getOptionalQueryErrorMessage } from '../lib/queryError';
import type { SleepPost } from '../lib/types';
import { queryKeys } from './queryKeys';

export function useCommunityState(enabled = true) {
  return useQuery({
    queryKey: queryKeys.communityState,
    queryFn: fetchMyCommunityState,
    staleTime: 30_000,
    enabled,
  });
}

export function useCommunityBoardUnread(enabled = true) {
  const query = useQuery({
    queryKey: [...queryKeys.boardUnreadBadges, 'community'] as const,
    queryFn: fetchCommunityBoardUnreadCount,
    enabled,
    staleTime: 60_000,
  });
  return query.data ?? 0;
}

export function useCommunityMembers(enabled = true) {
  return useQuery({
    queryKey: queryKeys.communityMembers,
    queryFn: fetchCommunityMembers,
    staleTime: 30_000,
    enabled,
  });
}

export function useCanViewUserPosts(userId: string | null, enabled = true) {
  return useQuery({
    queryKey: queryKeys.communityCanViewPosts(userId ?? ''),
    queryFn: () => canViewUserPosts(userId!),
    enabled: Boolean(userId) && enabled,
    staleTime: 30_000,
  });
}

export function useCommunityMutations() {
  const qc = useQueryClient();
  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: queryKeys.communityState });
    void qc.invalidateQueries({ queryKey: queryKeys.communityMembers });
    void qc.invalidateQueries({ queryKey: queryKeys.communityFeed });
    void qc.invalidateQueries({ queryKey: ['community-can-view-posts'] });
    void qc.invalidateQueries({ queryKey: ['user-posts'] });
  };

  const confirmPlace = useMutation({
    mutationFn: confirmCommunityPlace,
    onSuccess: (state) => {
      qc.setQueryData(queryKeys.communityState, state);
      invalidate();
    },
  });
  const clearPlace = useMutation({
    mutationFn: clearCommunityPlace,
    onSuccess: (state) => {
      qc.setQueryData(queryKeys.communityState, state);
      invalidate();
    },
  });
  const setSharePosts = useMutation({
    mutationFn: setCommunitySharePosts,
    onSuccess: (state: CommunityState) => {
      qc.setQueryData(queryKeys.communityState, state);
      invalidate();
    },
  });

  return { confirmPlace, clearPlace, setSharePosts };
}

export function useCommunityFeed(enabled = true) {
  const qc = useQueryClient();
  const query = useInfiniteQuery({
    queryKey: queryKeys.communityFeed,
    queryFn: ({ pageParam }) => fetchCommunityFeed(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => communityFeedNextCursor(lastPage),
    enabled,
  });

  const posts = useMemo(
    () => query.data?.pages.flat() ?? [],
    [query.data],
  );

  useEffect(() => {
    if (posts.length === 0) return;
    prefetchCachedImageUrls(posts.map((post) => post.avatarUrl));
  }, [posts]);

  const patchPost = useCallback((postId: string, patch: Partial<SleepPost>) => {
    patchPostInCache(qc, postId, patch, { feed: false });
  }, [qc]);

  return {
    posts,
    loading: query.isLoading,
    loadingMore: query.isFetchingNextPage,
    error: getOptionalQueryErrorMessage(query.error, 'Failed to load community feed'),
    hasMore: query.hasNextPage ?? false,
    loadMore: () => { void query.fetchNextPage(); },
    patchPost,
  };
}
