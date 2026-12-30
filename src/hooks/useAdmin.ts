import { keepPreviousData, useIsFetching, useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';
import {
  deleteAdminRoleDefinition,
  deleteAdminTag,
  denyAdminTagSuggestion,
  fetchAdminRoleDefinitions,
  fetchAdminTagSuggestions,
  fetchAdminTags,
  fetchAnalyticsMetrics,
  fetchAppUpdatePolicies,
  fetchAppVersions,
  fetchCommentReports,
  fetchCommentReportsQueue,
  fetchDailyActivity,
  fetchDashboardMetrics,
  fetchPostReports,
  fetchPostReportsQueue,
  fetchPremiumMetrics,
  fetchPremiumUsers,
  fetchRecentPosts,
  searchAdminUsers,
  sendAdminNotification,
  updateUserPremium,
  updateUserRoles,
  grantRoleToUsers,
  fetchAdminRoleMembers,
  upsertAdminRoleDefinition,
  approveAdminTagSuggestion,
  upsertAdminTag,
  dismissPostReports,
  dismissCommentReports,
  adminSoftDeletePost,
  adminDeleteComment,
  checkIsModerator,
  formatAdminRpcError,
  fetchAdminPost,
  fetchAdminPostEngagement,
  broadcastAdminNotification,
  fetchAdminCampaigns,
  upsertAdminCampaign,
  upsertAppUpdatePolicy,
  setAdminCampaignEnabled,
  deleteAdminCampaign,
  endAdminSlumberChallenge,
  adminCancelChallenge,
  createAdminSlumberChallenge,
  fetchAdminChallenges,
  fetchAdminSlumberChallenges,
  startAdminSlumberChallenge,
  updateAdminSlumberChallenge,
  fetchAdminDrawingRoster,
  setAdminDrawingParticipant,
  fetchAdminClubs,
  fetchAdminClubRoster,
  fetchAdminRegionalCommunities,
  fetchAdminRegionalCommunityRoster,
  fetchAdminUserDetail,
  fetchAdminUserConnections,
  fetchCommunityMetrics,
  fetchRegionalCommunityMetrics,
  fetchDataIssues,
  fetchSleepSources,
  fetchHealthMetrics,
  fetchTopInviters,
  resetUserStreak,
  setUserSuspended,
  deleteAdminUserAccount,
  type AnalyticsFilters,
  type TagDraft,
  type ChallengeListFilters,
  type ClubListFilters,
  type DataIssueFilters,
  type SleepSourceFilters,
  type RoleDefinitionDraft,
  type PremiumUserFilters,
  type ReportListFilters,
  type UserSearchFilters,
  type CatalogListFilters,
  type AdminCampaignDraft,
  type AdminSlumberChallengeDraft,
} from '../lib/admin';
import {
  ADMIN_CATALOG_STALE_MS,
  ADMIN_QUERY_GC_MS,
  ADMIN_QUERY_STALE_MS,
  ADMIN_REPORTS_STALE_MS,
} from '../lib/adminQueryCache';
import type { PaginationFilters } from '../lib/adminPagination';
import { clearTagsCache } from '../lib/tags';
import { clearRoleDefinitionCache } from '../lib/userRoles';
import { queryKeys } from './queryKeys';

const adminQueryOptions = {
  staleTime: ADMIN_QUERY_STALE_MS,
  gcTime: ADMIN_QUERY_GC_MS,
} as const;

const catalogQueryOptions = {
  staleTime: ADMIN_CATALOG_STALE_MS,
  gcTime: ADMIN_QUERY_GC_MS,
} as const;

export function useIsModerator(enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.isModerator,
    queryFn: checkIsModerator,
    enabled,
    staleTime: ADMIN_CATALOG_STALE_MS,
    gcTime: ADMIN_QUERY_GC_MS,
  });
}

export function useDashboardMetrics(enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.admin.dashboard,
    queryFn: fetchDashboardMetrics,
    enabled,
    ...adminQueryOptions,
  });
}

export function useAdminRefreshing() {
  return useIsFetching({ queryKey: queryKeys.admin.all }) > 0;
}

export function useAdminRefresh() {
  const qc = useQueryClient();
  const refreshing = useAdminRefreshing();

  const triggerRefresh = useCallback(() => {
    void qc.invalidateQueries({ queryKey: queryKeys.admin.all });
  }, [qc]);

  const refreshMetrics = useCallback(async () => {
    await qc.invalidateQueries({ queryKey: queryKeys.admin.dashboard });
  }, [qc]);

  return { triggerRefresh, refreshMetrics, refreshing };
}

export function usePostReportsQueue() {
  return useQuery({
    queryKey: queryKeys.admin.postReportsQueue,
    queryFn: fetchPostReportsQueue,
    staleTime: ADMIN_REPORTS_STALE_MS,
    gcTime: ADMIN_QUERY_GC_MS,
  });
}

export function useCommentReportsQueue() {
  return useQuery({
    queryKey: queryKeys.admin.commentReportsQueue,
    queryFn: fetchCommentReportsQueue,
    staleTime: ADMIN_REPORTS_STALE_MS,
    gcTime: ADMIN_QUERY_GC_MS,
  });
}

export function usePostReportsPage(filters: ReportListFilters, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.postReportsPage(filters),
    queryFn: () => fetchPostReports(filters),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: ADMIN_REPORTS_STALE_MS,
    gcTime: ADMIN_QUERY_GC_MS,
  });
}

export function useCommentReportsPage(filters: ReportListFilters, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.commentReportsPage(filters),
    queryFn: () => fetchCommentReports(filters),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: ADMIN_REPORTS_STALE_MS,
    gcTime: ADMIN_QUERY_GC_MS,
  });
}

function invalidateReportQueries(qc: ReturnType<typeof useQueryClient>) {
  void qc.invalidateQueries({ queryKey: ['admin', 'post-reports'] });
  void qc.invalidateQueries({ queryKey: ['admin', 'comment-reports'] });
  void qc.invalidateQueries({ queryKey: queryKeys.admin.dashboard });
}

export function useDismissPostReports() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (postId: string) => dismissPostReports(postId),
    onSuccess: () => invalidateReportQueries(qc),
  });
}

export function useDismissCommentReports() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (commentId: string) => dismissCommentReports(commentId),
    onSuccess: () => invalidateReportQueries(qc),
  });
}

export function useAdminSoftDeletePost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (postId: string) => adminSoftDeletePost(postId),
    onSuccess: () => invalidateReportQueries(qc),
  });
}

export function useAdminDeleteComment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (commentId: string) => adminDeleteComment(commentId),
    onSuccess: () => invalidateReportQueries(qc),
  });
}

export function useAdminTagsCatalog(filters: CatalogListFilters = {}) {
  return useQuery({
    queryKey: queryKeys.admin.tags(filters),
    queryFn: () => fetchAdminTags(filters),
    placeholderData: keepPreviousData,
    ...catalogQueryOptions,
  });
}

export function useAdminRoleDefinitions(filters: CatalogListFilters = {}) {
  return useQuery({
    queryKey: queryKeys.admin.roleDefinitions(filters),
    queryFn: () => fetchAdminRoleDefinitions(filters),
    placeholderData: keepPreviousData,
    ...catalogQueryOptions,
  });
}

export function useAppVersions() {
  return useQuery({
    queryKey: queryKeys.admin.appVersions,
    queryFn: fetchAppVersions,
    ...catalogQueryOptions,
  });
}

export function useDailyActivity(filters: AnalyticsFilters, enabled = true) {
  const ready = Boolean(filters.start && filters.end);
  return useQuery({
    queryKey: queryKeys.admin.analyticsActivity(filters),
    queryFn: () => fetchDailyActivity(filters),
    enabled: enabled && ready,
    placeholderData: keepPreviousData,
    ...adminQueryOptions,
  });
}

export function useAdminUserSearch(filters: UserSearchFilters, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.userSearch(filters),
    queryFn: () => searchAdminUsers(filters),
    enabled,
    placeholderData: keepPreviousData,
    ...adminQueryOptions,
  });
}

export function useAdminPostsPageData(filters: AnalyticsFilters) {
  const rangeFilters = useMemo(() => ({
    start: filters.start,
    end: filters.end,
    appVersion: filters.appVersion ?? null,
  }), [filters.start, filters.end, filters.appVersion]);

  const results = useQueries({
    queries: [
      {
        queryKey: queryKeys.admin.postsPageMetrics(rangeFilters),
        queryFn: () => fetchAnalyticsMetrics(rangeFilters),
        placeholderData: keepPreviousData,
        ...adminQueryOptions,
      },
      {
        queryKey: queryKeys.admin.postsPageActivity(rangeFilters),
        queryFn: () => fetchDailyActivity(rangeFilters),
        placeholderData: keepPreviousData,
        ...adminQueryOptions,
      },
      {
        queryKey: queryKeys.admin.recentPosts(filters),
        queryFn: () => fetchRecentPosts(filters),
        placeholderData: keepPreviousData,
        ...adminQueryOptions,
      },
    ],
  });

  const [metricsQ, activityQ, postsQ] = results;
  const loading = results.some((r) => r.isLoading && r.data === undefined);
  const fetching = metricsQ.isFetching || activityQ.isFetching;

  let error: string | null = null;
  if (metricsQ.isError) {
    error = formatAdminRpcError('Metrics', metricsQ.error);
  } else if (activityQ.isError) {
    error = formatAdminRpcError('Daily activity', activityQ.error);
  } else if (postsQ.isError) {
    error = formatAdminRpcError('Posts', postsQ.error);
  }

  return {
    metrics: metricsQ.data ?? null,
    activity: activityQ.data ?? [],
    posts: postsQ.data?.rows ?? [],
    postsTotal: postsQ.data?.total ?? 0,
    loading,
    fetching,
    postsFetching: postsQ.isFetching,
    error,
  };
}

export function useAdminAnalyticsBundle(filters: AnalyticsFilters) {
  const tagFilters = useMemo(
    () => ({ ...filters, page: 0, pageSize: 100 }),
    [filters],
  );

  const results = useQueries({
    queries: [
      {
        queryKey: queryKeys.admin.analyticsMetrics(filters),
        queryFn: () => fetchAnalyticsMetrics(filters),
        placeholderData: keepPreviousData,
        ...adminQueryOptions,
      },
      {
        queryKey: queryKeys.admin.analyticsTags(tagFilters),
        queryFn: () => fetchAdminTags(tagFilters),
        placeholderData: keepPreviousData,
        ...catalogQueryOptions,
      },
    ],
  });

  const [metricsQ, tagsQ] = results;

  // With placeholderData, isLoading is false while showing prior range — treat as
  // "no data yet" only when we have nothing to render.
  const loading = results.some((r) => r.isLoading && r.data === undefined);
  const fetching = results.some((r) => r.isFetching);

  let error: string | null = null;
  if (metricsQ.isError) {
    error = formatAdminRpcError('Metrics', metricsQ.error);
  } else if (tagsQ.isError) {
    error = formatAdminRpcError('Tags', tagsQ.error);
  }

  const tags = tagsQ.data?.rows
    ? [...tagsQ.data.rows].sort((a, b) => b.usage_count - a.usage_count)
    : [];

  return {
    metrics: metricsQ.data ?? null,
    tags,
    loading,
    fetching,
    error,
  };
}

export function useUpsertAdminTag() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (tag: TagDraft) => upsertAdminTag(tag),
    onSuccess: () => {
      clearTagsCache();
      void qc.invalidateQueries({ queryKey: ['admin', 'tags'] });
      void qc.invalidateQueries({ queryKey: ['admin', 'analytics', 'tags'] });
      void qc.invalidateQueries({ queryKey: queryKeys.tags });
    },
  });
}

export function useDeleteAdminTag() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (value: string) => deleteAdminTag(value),
    onSuccess: () => {
      clearTagsCache();
      void qc.invalidateQueries({ queryKey: ['admin', 'tags'] });
      void qc.invalidateQueries({ queryKey: ['admin', 'analytics', 'tags'] });
      void qc.invalidateQueries({ queryKey: queryKeys.tags });
    },
  });
}

export function useAdminTagSuggestions() {
  return useQuery({
    queryKey: queryKeys.admin.tagSuggestions,
    queryFn: fetchAdminTagSuggestions,
    staleTime: 15_000,
  });
}

function invalidatePublishedTags(qc: ReturnType<typeof useQueryClient>) {
  clearTagsCache();
  void qc.invalidateQueries({ queryKey: ['admin', 'tags'] });
  void qc.invalidateQueries({ queryKey: ['admin', 'analytics', 'tags'] });
  void qc.invalidateQueries({ queryKey: queryKeys.tags });
  void qc.invalidateQueries({ queryKey: queryKeys.admin.tagSuggestions });
}

export function useApproveAdminTagSuggestion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, tag }: { id: string; tag: TagDraft }) => approveAdminTagSuggestion(id, tag),
    onSuccess: () => invalidatePublishedTags(qc),
  });
}

export function useDenyAdminTagSuggestion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => denyAdminTagSuggestion(id),
    onSuccess: () => invalidatePublishedTags(qc),
  });
}

export function useUpsertAdminRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (role: RoleDefinitionDraft) => upsertAdminRoleDefinition(role),
    onSuccess: () => {
      clearRoleDefinitionCache();
      void qc.invalidateQueries({ queryKey: ['admin', 'role-definitions'] });
      void qc.invalidateQueries({ queryKey: queryKeys.assignableRoles });
      void qc.invalidateQueries({ queryKey: queryKeys.avatarRoleStyles });
    },
  });
}

export function useDeleteAdminRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (key: string) => deleteAdminRoleDefinition(key),
    onSuccess: () => {
      clearRoleDefinitionCache();
      void qc.invalidateQueries({ queryKey: ['admin', 'role-definitions'] });
      void qc.invalidateQueries({ queryKey: queryKeys.assignableRoles });
      void qc.invalidateQueries({ queryKey: queryKeys.avatarRoleStyles });
    },
  });
}

export function useAdminRoleMembers(roleKey: string | null) {
  return useQuery({
    queryKey: queryKeys.admin.roleMembers(roleKey ?? ''),
    queryFn: () => fetchAdminRoleMembers(roleKey!),
    enabled: Boolean(roleKey),
    ...adminQueryOptions,
  });
}

export function useGrantRoleToUsers() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ roleKey, identifiers }: { roleKey: string; identifiers: string[] }) =>
      grantRoleToUsers(roleKey, identifiers),
    onSuccess: (_data, vars) => {
      void qc.invalidateQueries({ queryKey: ['admin', 'role-definitions'] });
      void qc.invalidateQueries({ queryKey: queryKeys.admin.roleMembers(vars.roleKey) });
      void qc.invalidateQueries({ queryKey: ['admin', 'user-search'] });
      void qc.invalidateQueries({ queryKey: ['admin', 'user-detail'] });
      void qc.invalidateQueries({ queryKey: ['admin', 'analytics', 'users'] });
      void qc.invalidateQueries({ queryKey: queryKeys.admin.dashboard });
    },
  });
}

export function useUpdateUserRoles() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, roles }: { userId: string; roles: string[] }) =>
      updateUserRoles(userId, roles),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'user-search'] });
      void qc.invalidateQueries({ queryKey: ['admin', 'analytics', 'users'] });
      void qc.invalidateQueries({ queryKey: queryKeys.admin.dashboard });
    },
  });
}

export function useUpdateUserPremium() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      userId,
      isPremium,
      premiumUntil,
    }: {
      userId: string;
      isPremium: boolean;
      premiumUntil: string | null;
    }) => updateUserPremium(userId, isPremium, premiumUntil),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'user-search'] });
      void qc.invalidateQueries({ queryKey: ['admin', 'analytics', 'users'] });
      void qc.invalidateQueries({ queryKey: queryKeys.admin.dashboard });
      void qc.invalidateQueries({ queryKey: queryKeys.admin.premiumMetrics });
      void qc.invalidateQueries({ queryKey: ['admin', 'premium', 'users'] });
    },
  });
}

export function usePremiumMetrics() {
  return useQuery({
    queryKey: queryKeys.admin.premiumMetrics,
    queryFn: fetchPremiumMetrics,
    ...adminQueryOptions,
  });
}

export function usePremiumUsers(filters: PremiumUserFilters, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.premiumUsers(filters),
    queryFn: () => fetchPremiumUsers(filters),
    enabled,
    placeholderData: keepPreviousData,
    ...adminQueryOptions,
  });
}

export function useSendAdminNotification() {
  return useMutation({
    mutationFn: ({ userId, message }: { userId: string; message: string }) =>
      sendAdminNotification(userId, message),
  });
}

export function useAdminPost(postId: string | null) {
  return useQuery({
    queryKey: queryKeys.admin.postRaw(postId ?? ''),
    queryFn: () => fetchAdminPost(postId!),
    enabled: Boolean(postId),
    ...adminQueryOptions,
  });
}

export function useAdminPostEngagement(postId: string | null) {
  return useQuery({
    queryKey: queryKeys.admin.postEngagement(postId ?? ''),
    queryFn: () => fetchAdminPostEngagement(postId!),
    enabled: Boolean(postId),
    ...adminQueryOptions,
  });
}

export function useHealthMetrics(
  range: { start: string; end: string },
  enabled = true,
) {
  const ready = Boolean(range.start && range.end && range.start <= range.end);
  return useQuery({
    queryKey: queryKeys.admin.healthMetrics(range),
    queryFn: () => fetchHealthMetrics(range),
    enabled: enabled && ready,
    ...adminQueryOptions,
  });
}

export function useTopInviters(
  range: { start: string; end: string },
  enabled = true,
) {
  const ready = Boolean(range.start && range.end && range.start <= range.end);
  return useQuery({
    queryKey: queryKeys.admin.topInviters(range),
    queryFn: () => fetchTopInviters(range),
    enabled: enabled && ready,
    ...adminQueryOptions,
  });
}

export function useCommunityMetrics(enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.communityMetrics,
    queryFn: fetchCommunityMetrics,
    enabled,
    ...adminQueryOptions,
  });
}

export function useRegionalCommunityMetrics(enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.regionalCommunityMetrics,
    queryFn: fetchRegionalCommunityMetrics,
    enabled,
    ...adminQueryOptions,
  });
}

export function useAdminRegionalCommunities(filters: ClubListFilters, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.regionalCommunities(filters),
    queryFn: () => fetchAdminRegionalCommunities(filters),
    enabled,
    placeholderData: keepPreviousData,
    ...adminQueryOptions,
  });
}

export function useAdminRegionalCommunityRoster(communityId: string | null) {
  return useQuery({
    queryKey: queryKeys.admin.regionalCommunityRoster(communityId ?? ''),
    queryFn: () => fetchAdminRegionalCommunityRoster(communityId!),
    enabled: Boolean(communityId),
    ...adminQueryOptions,
  });
}

export function useAdminSlumberChallenges(filters: ChallengeListFilters, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.slumberChallenges(filters),
    queryFn: () => fetchAdminSlumberChallenges(filters),
    enabled,
    placeholderData: keepPreviousData,
    ...adminQueryOptions,
  });
}

function invalidateSlumberChallenges(qc: ReturnType<typeof useQueryClient>) {
  void qc.invalidateQueries({ queryKey: ['admin', 'slumber-challenges'] });
  void qc.invalidateQueries({ queryKey: ['admin', 'community', 'challenges'] });
  void qc.invalidateQueries({ queryKey: queryKeys.admin.campaigns });
  void qc.invalidateQueries({ queryKey: ['challenge'] });
}

export function useCreateAdminSlumberChallenge() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createAdminSlumberChallenge,
    onSuccess: () => invalidateSlumberChallenges(qc),
  });
}

export function useUpdateAdminSlumberChallenge() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ challengeId, draft }: { challengeId: string; draft: AdminSlumberChallengeDraft }) =>
      updateAdminSlumberChallenge(challengeId, draft),
    onSuccess: () => invalidateSlumberChallenges(qc),
  });
}

export function useStartAdminSlumberChallenge() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (challengeId: string) => startAdminSlumberChallenge(challengeId),
    onSuccess: () => invalidateSlumberChallenges(qc),
  });
}

export function useAdminChallenges(filters: ChallengeListFilters, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.challenges(filters),
    queryFn: () => fetchAdminChallenges(filters),
    enabled,
    placeholderData: keepPreviousData,
    ...adminQueryOptions,
  });
}

export function useAdminClubs(filters: PaginationFilters, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.clubs(filters),
    queryFn: () => fetchAdminClubs(filters),
    enabled,
    placeholderData: keepPreviousData,
    ...adminQueryOptions,
  });
}

export function useAdminClubRoster(clubId: string | null) {
  return useQuery({
    queryKey: queryKeys.admin.clubRoster(clubId ?? ''),
    queryFn: () => fetchAdminClubRoster(clubId!),
    enabled: Boolean(clubId),
    ...adminQueryOptions,
  });
}

export function useDataIssues(filters: DataIssueFilters, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.dataIssues(filters),
    queryFn: () => fetchDataIssues(filters),
    enabled,
    placeholderData: keepPreviousData,
    ...adminQueryOptions,
  });
}

export function useAdminSleepSources(filters: SleepSourceFilters, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.sleepSources(filters),
    queryFn: () => fetchSleepSources(filters),
    enabled,
    placeholderData: keepPreviousData,
    ...adminQueryOptions,
  });
}

export function useAdminUserDetail(userId: string | null) {
  return useQuery({
    queryKey: queryKeys.admin.userDetail(userId ?? ''),
    queryFn: () => fetchAdminUserDetail(userId!),
    enabled: Boolean(userId),
    ...adminQueryOptions,
  });
}

export function useAdminUserConnections(userId: string | null) {
  return useQuery({
    queryKey: queryKeys.admin.userConnections(userId ?? ''),
    queryFn: () => fetchAdminUserConnections(userId!),
    enabled: Boolean(userId),
    ...adminQueryOptions,
  });
}

export function useAdminUserPosts(filters: AnalyticsFilters, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.userPosts(filters),
    queryFn: () => fetchRecentPosts(filters),
    enabled,
    ...adminQueryOptions,
  });
}

export function useResetUserStreak() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => resetUserStreak(userId),
    onSuccess: (_data, userId) => {
      void qc.invalidateQueries({ queryKey: queryKeys.admin.userDetail(userId) });
    },
  });
}

export function useSetUserSuspended() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, suspended }: { userId: string; suspended: boolean }) =>
      setUserSuspended(userId, suspended),
    onSuccess: (_data, { userId }) => {
      void qc.invalidateQueries({ queryKey: queryKeys.admin.userDetail(userId) });
      void qc.invalidateQueries({ queryKey: ['admin', 'user-search'] });
    },
  });
}

export function useDeleteAdminUserAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => deleteAdminUserAccount(userId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'user-search'] });
      void qc.invalidateQueries({ queryKey: ['admin', 'analytics', 'users'] });
      void qc.invalidateQueries({ queryKey: queryKeys.admin.dashboard });
      void qc.invalidateQueries({ queryKey: queryKeys.admin.premiumMetrics });
      void qc.invalidateQueries({ queryKey: ['admin', 'premium', 'users'] });
    },
  });
}

export function useAdminCancelChallenge() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (challengeId: string) => adminCancelChallenge(challengeId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'community'] });
      void qc.invalidateQueries({ queryKey: ['admin', 'slumber-challenges'] });
      void qc.invalidateQueries({ queryKey: queryKeys.admin.dashboard });
    },
  });
}

export function useBroadcastAdminNotification() {
  return useMutation({
    mutationFn: ({
      message,
      role,
      joinedWithinDays,
      limit,
    }: {
      message: string;
      role?: string | null;
      joinedWithinDays?: number | null;
      limit?: number;
    }) => broadcastAdminNotification(message, { role, joinedWithinDays, limit }),
  });
}

export function useAdminCampaigns() {
  return useQuery({
    queryKey: queryKeys.admin.campaigns,
    queryFn: fetchAdminCampaigns,
    ...adminQueryOptions,
  });
}

export function useUpsertAdminCampaign() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (draft: AdminCampaignDraft) => upsertAdminCampaign(draft),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.admin.campaigns });
    },
  });
}

export function useSetAdminCampaignEnabled() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, enabled }: { id: string; enabled: boolean }) =>
      setAdminCampaignEnabled(id, enabled),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.admin.campaigns });
    },
  });
}

export function useDeleteAdminCampaign() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteAdminCampaign(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.admin.campaigns });
    },
  });
}

export function useAppUpdatePolicies() {
  return useQuery({
    queryKey: queryKeys.admin.appUpdatePolicy,
    queryFn: fetchAppUpdatePolicies,
    ...catalogQueryOptions,
  });
}

export function useUpsertAppUpdatePolicy() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: upsertAppUpdatePolicy,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.admin.appUpdatePolicy });
    },
  });
}

export function useEndAdminSlumberChallenge() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (challengeId: string) => endAdminSlumberChallenge(challengeId),
    onSuccess: () => invalidateSlumberChallenges(qc),
  });
}

export function useAdminDrawingRoster(challengeId: string | null) {
  return useQuery({
    queryKey: ['admin', 'drawing-roster', challengeId],
    queryFn: () => fetchAdminDrawingRoster(challengeId!),
    enabled: Boolean(challengeId),
    ...adminQueryOptions,
  });
}

export function useSetAdminDrawingParticipant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      challengeId,
      userId,
      patch,
    }: {
      challengeId: string;
      userId: string;
      patch: { ineligible?: boolean; alternateEntries?: number };
    }) => setAdminDrawingParticipant(challengeId, userId, patch),
    onSuccess: (_data, vars) => {
      void qc.invalidateQueries({ queryKey: ['admin', 'drawing-roster', vars.challengeId] });
    },
  });
}

export function useAdminSoftDeletePostFromGrid() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (postId: string) => adminSoftDeletePost(postId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'posts'] });
      void qc.invalidateQueries({ queryKey: queryKeys.admin.dashboard });
    },
  });
}
