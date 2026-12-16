import { Link } from 'react-router-dom';
import { useCallback, useMemo, useState } from 'react';
import type { GridColDef, GridSortModel } from '@mui/x-data-grid';
import type { RecentPostRow } from '../../lib/admin';
import { formatRangeLabel } from '../../lib/analyticsRange';
import { useAdmin } from '../../context/AdminContext';
import { useAdminServerGrid } from '../../hooks/useAdminServerGrid';
import type { AdminGridSortType } from '../../lib/adminGridQuery';
import {
  useAdminPostsPageData,
  useAppVersions,
  useAdminSoftDeletePostFromGrid,
} from '../../hooks/useAdmin';
import type { AdminAnalyticsScreenProps } from './adminAnalyticsTypes';
import AdminActivityChart from './AdminActivityChart';
import AdminAnalyticsFilters from './AdminAnalyticsFilters';
import AdminDataGrid from './AdminDataGrid';
import AdminListToolbar from './AdminListToolbar';
import AdminMetricCard from './AdminMetricCard';
import AdminPostPreviewDialog from './AdminPostPreviewDialog';
import AdminPostRawPanel from './AdminPostRawPanel';
import AdminSection, { AdminTableSummary } from './AdminSection';
import AdminUserLink from './AdminUserLink';
import { buildRecentPostColumns, postMobileSummary } from './postGridColumns';

const POST_ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const POST_DEFAULT_SORT: GridSortModel = [{ field: 'created_at', sort: 'desc' }];
const POST_SORT_TYPES: Record<string, AdminGridSortType> = {
  sleep_date: 'date',
  asleep_minutes: 'number',
  in_bed_minutes: 'number',
  core_minutes: 'number',
  deep_minutes: 'number',
  rem_minutes: 'number',
  awake_minutes: 'number',
  kudos_count: 'number',
  comments_count: 'number',
  created_at: 'date',
};

type RawPostTarget = {
  id: string;
  title?: string | null;
  username?: string | null;
};

type PostPreviewTarget = {
  id: string;
  row: RecentPostRow | null;
};

type Props = AdminAnalyticsScreenProps & {
  userId?: string | null;
};

export default function AdminPosts({
  range,
  preset,
  appVersion,
  onPresetChange,
  onRangeChange,
  onAppVersionChange,
  userId = null,
}: Props) {
  const { refreshing } = useAdmin();
  const [stageMessage, setStageMessage] = useState<string | null>(null);
  const [actingPostId, setActingPostId] = useState<string | null>(null);
  const [postIdLookup, setPostIdLookup] = useState('');
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [rawPost, setRawPost] = useState<RawPostTarget | null>(null);
  const [previewPost, setPreviewPost] = useState<PostPreviewTarget | null>(null);
  const [expandedRawIds, setExpandedRawIds] = useState<ReadonlySet<string>>(() => new Set());

  const baseFilters = useMemo(() => ({
    start: range.start,
    end: range.end,
    appVersion: appVersion || null,
    userId,
  }), [range.start, range.end, appVersion, userId]);

  const grid = useAdminServerGrid({
    persistKey: 'admin-posts-v3',
    defaultSort: POST_DEFAULT_SORT,
    sortTypes: POST_SORT_TYPES,
    resetPageDeps: [range.start, range.end, appVersion, userId],
  });
  const filters = useMemo(() => ({
    ...baseFilters,
    page: grid.paginationModel.page,
    pageSize: grid.paginationModel.pageSize,
    ...grid.query,
  }), [baseFilters, grid.paginationModel.page, grid.paginationModel.pageSize, grid.query]);

  const versionsQuery = useAppVersions();
  const versions = versionsQuery.data ?? [];
  const versionsLoading = versionsQuery.isLoading;

  const { metrics, activity, posts, postsTotal, loading, fetching, postsFetching, error } = useAdminPostsPageData(filters);
  const softDeleteMutation = useAdminSoftDeletePostFromGrid();

  const rangeLabel = formatRangeLabel(range);
  const versionLabel = appVersion ? `v${appVersion}` : 'all versions';
  const postsPerActive = metrics && metrics.active_users > 0
    ? (metrics.posts / metrics.active_users).toFixed(1)
    : '—';

  const closeRaw = useCallback(() => setRawPost(null), []);

  const openRaw = useCallback((target: RawPostTarget) => {
    setLookupError(null);
    setRawPost(target);
  }, []);

  const parsePostId = useCallback((rawId: string): string | null => {
    const id = rawId.trim();
    if (!POST_ID_RE.test(id)) {
      setLookupError('Enter a valid post UUID.');
      return null;
    }
    setLookupError(null);
    return id;
  }, []);

  const softDeletePost = useCallback(async (post: RecentPostRow) => {
    if (!window.confirm(`Soft-delete “${post.title}”? Reports will be dismissed.`)) return;
    setStageMessage(null);
    setActingPostId(post.id);
    try {
      await softDeleteMutation.mutateAsync(post.id);
      setStageMessage(`Removed ${post.title}.`);
    } catch (err: unknown) {
      setStageMessage(err instanceof Error ? err.message : 'Could not delete post.');
    } finally {
      setActingPostId(null);
    }
  }, [softDeleteMutation]);

  const openPost = useCallback((post: RecentPostRow) => {
    setPreviewPost({ id: post.id, row: post });
  }, []);

  const openPostById = useCallback((rawId: string) => {
    const id = parsePostId(rawId);
    if (!id) return;
    const match = posts.find((post) => post.id === id) ?? null;
    setPreviewPost({ id, row: match });
  }, [parsePostId, posts]);

  const openRawById = useCallback((rawId: string) => {
    const id = parsePostId(rawId);
    if (!id) return;
    const match = posts.find((post) => post.id === id);
    openRaw({
      id,
      title: match?.title,
      username: match?.username,
    });
  }, [openRaw, parsePostId, posts]);

  const toggleRaw = useCallback((postId: string) => {
    setExpandedRawIds((prev) => {
      const next = new Set(prev);
      if (next.has(postId)) next.delete(postId);
      else next.add(postId);
      return next;
    });
  }, []);

  const columns = useMemo<GridColDef<RecentPostRow>[]>(() => (
    buildRecentPostColumns({
      actingPostId,
      expandedRawIds,
      onToggleRaw: toggleRaw,
      onOpenPost: openPost,
      onSoftDelete: softDeletePost,
    })
  ), [actingPostId, expandedRawIds, toggleRaw, openPost, softDeletePost]);

  return (
    <AdminSection
      className="admin-posts"
      lead={userId
        ? (
          <>
            Posts for{' '}
            <AdminUserLink
              id={userId}
              username={posts[0]?.username ?? 'this user'}
            />
            {' '}in the selected date range.
          </>
        )
        : 'Browse sleep posts in the selected date range (paginated). Inspect the raw sleep_posts row, soft-delete, or open a post. Lookup any post by ID (not shown in the friends feed).'}
      error={error}
    >
      <AdminAnalyticsFilters
        range={range}
        preset={preset}
        appVersion={appVersion}
        versions={versions}
        versionsLoading={versionsLoading}
        loading={loading || fetching || refreshing}
        onPresetChange={onPresetChange}
        onRangeChange={onRangeChange}
        onAppVersionChange={onAppVersionChange}
      />


      {rawPost ? (
        <AdminPostRawPanel
          postId={rawPost.id}
          title={rawPost.title}
          username={rawPost.username}
          onClose={closeRaw}
        />
      ) : null}

      <AdminPostPreviewDialog
        postId={previewPost?.id ?? null}
        row={previewPost?.row}
        onClose={() => setPreviewPost(null)}
      />

      {!loading && metrics ? (
        <>
          <AdminTableSummary>
            {rangeLabel} · {versionLabel}
            {postsTotal > 0
              ? ` · ${postsTotal} post${postsTotal === 1 ? '' : 's'}`
              + ` · page ${grid.paginationModel.page + 1}`
              + ` (${posts.length} shown)`
              : ''}
          </AdminTableSummary>

          <div className="admin-metric-grid admin-metric-grid--dense">
            <AdminMetricCard label="Sleep posts" value={metrics.posts} sub={rangeLabel} />
            <AdminMetricCard
              label="Wearable logs"
              value={metrics.wearable_posts}
              sub={`${metrics.manual_posts} manual`}
            />
            <AdminMetricCard
              label="Dream logs"
              value={metrics.posts_with_dreams}
              sub="With dream text"
            />
            <AdminMetricCard
              label="Active posters"
              value={metrics.active_users}
              sub={`${postsPerActive} posts per poster`}
            />
          </div>

          {activity.length > 0 ? (
            <div className="admin-chart-grid admin-chart-grid--single">
              <AdminActivityChart title="Daily posts" rows={activity} series="posts" color="var(--core)" />
            </div>
          ) : null}

          <AdminListToolbar>
            <AdminTableSummary>
              <Link to="/admin/reports">Post reports</Link>
            </AdminTableSummary>
          </AdminListToolbar>

        </>
      ) : null}

          {stageMessage ? (
            <p className={stageMessage.startsWith('Removed') ? 'admin-muted' : 'admin-error'}
            >
              {stageMessage}
            </p>
          ) : null}

          <AdminDataGrid
            persistKey="admin-posts-v3"
            rows={posts}
            columns={columns}
            mobileSummary={postMobileSummary}
            search={(
              <div className="admin-grid-search">
                <span className="admin-grid-search-label" id="admin-post-id-lookup-label">Open post by ID</span>
                <div className="admin-post-id-lookup">
                  <input
                    id="admin-post-id-lookup"
                    className="admin-input"
                    type="search"
                    inputMode="text"
                    autoComplete="off"
                    spellCheck={false}
                    aria-labelledby="admin-post-id-lookup-label"
                    placeholder="Paste post UUID…"
                    value={postIdLookup}
                    onChange={(e) => {
                      setPostIdLookup(e.target.value);
                      if (lookupError) setLookupError(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        openRawById(postIdLookup);
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="admin-button admin-button-ghost"
                    onClick={() => openRawById(postIdLookup)}
                  >
                    Raw
                  </button>
                  <button
                    type="button"
                    className="admin-button admin-button-ghost"
                    onClick={() => openPostById(postIdLookup)}
                  >
                    Open
                  </button>
                </div>
                {lookupError ? <p className="admin-error admin-filter-note">{lookupError}</p> : null}
              </div>
            )}
            getRowId={(row) => row.id}
            loading={postsFetching}
            label="Sleep posts"
            ignoreDiacritics
            localeText={{ noRowsLabel: 'No posts match your filters.' }}
            getEstimatedRowHeight={() => 52}
            getRowHeight={(params) => (expandedRawIds.has(String(params.id)) ? 'auto' : 52)}
            {...grid.gridProps}
            serverPagination={{
              rowCount: postsTotal,
              paginationModel: grid.paginationModel,
              onPaginationModelChange: grid.setPaginationModel,
            }}
            initialState={{
              columns: {
                columnVisibilityModel: {
                  id: false,
                  user_id: false,
                  source_device: false,
                  is_custom: false,
                  in_bed_minutes: false,
                  core_minutes: false,
                  deep_minutes: false,
                  rem_minutes: false,
                  awake_minutes: false,
                  has_dream: false,
                  raw: false,
                },
              },
            }}
          />
    </AdminSection>
  );
}
