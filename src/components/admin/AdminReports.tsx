import { useMemo, useState } from 'react';
import type { GridSortModel } from '@mui/x-data-grid';
import type { CommentReportRow, PostReportRow } from '../../lib/admin';
import { getOptionalQueryErrorMessage } from '../../lib/queryError';
import { groupCommentReports, groupPostReports } from '../../lib/groupReports';
import {
  useAdminDeleteComment,
  useAdminSoftDeletePost,
  useCommentReportsPage,
  useCommentReportsQueue,
  useDismissCommentReports,
  useDismissPostReports,
  usePostReportsPage,
  usePostReportsQueue,
} from '../../hooks/useAdmin';
import { useAdminServerGrid } from '../../hooks/useAdminServerGrid';
import type { AdminGridSortType } from '../../lib/adminGridQuery';
import AdminDataGrid from './AdminDataGrid';
import AdminReportReviewQueue from './AdminReportReviewQueue';
import AdminSection, { AdminTableSummary } from './AdminSection';
import AdminTabs from './AdminTabs';
import {
  buildCommentReportColumns,
  buildPostReportColumns,
  commentReportMobileSummary,
  postReportMobileSummary,
  reportTableColumnVisibility,
} from './reportGridColumns';

type Tab = 'posts' | 'comments';
type View = 'queue' | 'table';

const postColumns = buildPostReportColumns();
const commentColumns = buildCommentReportColumns();
const REPORT_DEFAULT_SORT: GridSortModel = [{ field: 'created_at', sort: 'desc' }];
const REPORT_SORT_TYPES: Record<string, AdminGridSortType> = {
  author_posts_count: 'number',
  author_report_count: 'number',
  post_report_count: 'number',
  comment_report_count: 'number',
  created_at: 'date',
  author_joined: 'date',
  post_created_at: 'date',
  post_sleep_date: 'date',
  comment_created_at: 'date',
};

export default function AdminReports() {
  const [tab, setTab] = useState<Tab>('posts');
  const [view, setView] = useState<View>('queue');
  const [actingKey, setActingKey] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const grid = useAdminServerGrid({
    persistKey: `admin-reports-v2-${tab}`,
    defaultSort: REPORT_DEFAULT_SORT,
    sortTypes: REPORT_SORT_TYPES,
    resetModelDeps: [tab],
  });
  const tableFilters = useMemo(() => ({
    page: grid.paginationModel.page,
    pageSize: grid.paginationModel.pageSize,
    ...grid.query,
  }), [grid.paginationModel.page, grid.paginationModel.pageSize, grid.query]);

  const postQueueQuery = usePostReportsQueue();
  const commentQueueQuery = useCommentReportsQueue();
  const postTableQuery = usePostReportsPage(tableFilters, view === 'table' && tab === 'posts');
  const commentTableQuery = useCommentReportsPage(tableFilters, view === 'table' && tab === 'comments');

  const postReports = postQueueQuery.data?.rows ?? [];
  const commentReports = commentQueueQuery.data?.rows ?? [];
  const tableRows = tab === 'posts'
    ? (postTableQuery.data?.rows ?? [])
    : (commentTableQuery.data?.rows ?? []);
  const tableTotal = tab === 'posts'
    ? (postTableQuery.data?.total ?? 0)
    : (commentTableQuery.data?.total ?? 0);

  const loading = view === 'queue'
    ? (tab === 'posts' ? postQueueQuery.isLoading : commentQueueQuery.isLoading)
    : (tab === 'posts' ? postTableQuery.isLoading : commentTableQuery.isLoading);
  const tableFetching = tab === 'posts' ? postTableQuery.isFetching : commentTableQuery.isFetching;

  const queueError = postQueueQuery.error ?? commentQueueQuery.error;
  const tableError = postTableQuery.error ?? commentTableQuery.error;
  const errorMessage = view === 'queue'
    ? getOptionalQueryErrorMessage(queueError, 'Could not load reports.')
    : getOptionalQueryErrorMessage(tableError, 'Could not load reports.');

  const reportCounts = useMemo(() => ({
    posts: postQueueQuery.data?.total ?? 0,
    comments: commentQueueQuery.data?.total ?? 0,
  }), [postQueueQuery.data?.total, commentQueueQuery.data?.total]);

  const dismissPostMutation = useDismissPostReports();
  const dismissCommentMutation = useDismissCommentReports();
  const removePostMutation = useAdminSoftDeletePost();
  const removeCommentMutation = useAdminDeleteComment();

  const postGroups = useMemo(() => groupPostReports(postReports), [postReports]);
  const commentGroups = useMemo(() => groupCommentReports(commentReports), [commentReports]);

  const columns = tab === 'posts' ? postColumns : commentColumns;
  const total = tab === 'posts' ? reportCounts.posts : reportCounts.comments;
  const groupCount = tab === 'posts' ? postGroups.length : commentGroups.length;

  const runAction = async (key: string, action: () => Promise<unknown>) => {
    setActionError(null);
    setActingKey(key);
    try {
      await action();
    } catch (e: unknown) {
      setActionError(e instanceof Error ? e.message : 'Action failed.');
    } finally {
      setActingKey(null);
    }
  };

  const dismissPost = (postId: string) => {
    void runAction(`post:${postId}`, () => dismissPostMutation.mutateAsync(postId));
  };

  const dismissComment = (commentId: string) => {
    void runAction(`comment:${commentId}`, () => dismissCommentMutation.mutateAsync(commentId));
  };

  const removePost = (postId: string) => {
    void runAction(`post:${postId}`, () => removePostMutation.mutateAsync(postId));
  };

  const removeComment = (commentId: string) => {
    void runAction(`comment:${commentId}`, () => removeCommentMutation.mutateAsync(commentId));
  };

  return (
    <AdminSection
      lead="Review reported posts and comments in place — content is shown on each card. Close reports to clear the queue, or remove the content when it violates guidelines."
      error={errorMessage}
    >
      <AdminTabs
        ariaLabel="Report type"
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'posts', label: `Post reports (${reportCounts.posts})` },
          { id: 'comments', label: `Comment reports (${reportCounts.comments})` },
        ]}
      />

      <AdminTabs
        ariaLabel="Reports view"
        active={view}
        onChange={setView}
        className="admin-tabs-view"
        tabs={[
          { id: 'queue', label: 'Review queue' },
          { id: 'table', label: 'All reports (table)' },
        ]}
      />

      {loading && view === 'queue' ? <p className="admin-muted">Loading reports…</p> : null}

      {!loading && view === 'queue' ? (
        <>
          {groupCount > 0 ? (
            <AdminTableSummary>
              {groupCount} {tab === 'posts' ? 'post' : 'comment'}
              {groupCount === 1 ? '' : 's'} with reports ({total} total report{total === 1 ? '' : 's'})
            </AdminTableSummary>
          ) : null}
          <AdminReportReviewQueue
            tab={tab}
            postGroups={postGroups}
            commentGroups={commentGroups}
            actingKey={actingKey}
            actionError={actionError}
            onDismissPost={dismissPost}
            onDismissComment={dismissComment}
            onRemovePost={removePost}
            onRemoveComment={removeComment}
          />
        </>
      ) : null}

      {view === 'table' && tableTotal > 0 ? (
        <AdminTableSummary>
          {tableTotal} {tab} report{tableTotal === 1 ? '' : 's'}
        </AdminTableSummary>
      ) : null}

      {view === 'table' && !loading && !tableFetching && tableTotal === 0 ? (
        <p className="admin-muted admin-empty">No {tab} reports yet.</p>
      ) : view === 'table' ? (
        <AdminDataGrid
          persistKey={`admin-reports-v2-${tab}`}
          rows={tableRows as PostReportRow[] | CommentReportRow[]}
          columns={columns}
          mobileSummary={tab === 'posts' ? postReportMobileSummary : commentReportMobileSummary}
          getRowId={(row) => row.id}
          loading={loading || tableFetching}
          label={`${tab} reports`}
          {...grid.gridProps}
          serverPagination={{
            rowCount: tableTotal,
            paginationModel: grid.paginationModel,
            onPaginationModelChange: grid.setPaginationModel,
          }}
          initialState={{
            columns: {
              columnVisibilityModel: reportTableColumnVisibility,
            },
          }}
        />
      ) : null}
    </AdminSection>
  );
}
