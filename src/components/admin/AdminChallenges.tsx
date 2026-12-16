import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { GridColDef, GridSortModel } from '@mui/x-data-grid';
import type { AdminChallengeRow } from '../../lib/admin';
import { formatAdminChallengeTitle } from '../../lib/format';
import { getOptionalQueryErrorMessage } from '../../lib/queryError';
import { useAdminServerGrid } from '../../hooks/useAdminServerGrid';
import type { AdminGridSortType } from '../../lib/adminGridQuery';
import {
  useAdminCancelChallenge,
  useAdminChallenges,
  useCommunityMetrics,
} from '../../hooks/useAdmin';
import { AdminCurrentChallenges } from './AdminSnapshotCommunity';
import AdminDataGrid from './AdminDataGrid';
import AdminGridAction from './AdminGridAction';
import AdminGridActions from './AdminGridActions';
import AdminMetricCard from './AdminMetricCard';
import AdminSection from './AdminSection';
import AdminUserLink from './AdminUserLink';
import { AdminStatusPill, gridActionsColumn, usernameColumn } from './gridColumnHelpers';
import { dateColumn } from './dateColumn';

const CHALLENGE_DEFAULT_SORT: GridSortModel = [{ field: 'created_at', sort: 'desc' }];
const CHALLENGE_SORT_TYPES: Record<string, AdminGridSortType> = {
  goal_minutes: 'number',
  participant_count: 'number',
  created_at: 'date',
};

function formatGoalMinutes(minutes: number): string {
  const h = Math.round(minutes / 60);
  return `${h}h goal`;
}

const challengeMobileSummary = {
  title: (row: AdminChallengeRow) => formatAdminChallengeTitle(row),
  searchText: (row: AdminChallengeRow) => `${formatAdminChallengeTitle(row)} ${row.creator_username} ${row.status}`,
  status: (row: AdminChallengeRow) => (
    <AdminStatusPill tone={row.status === 'active' ? 'on' : row.status === 'cancelled' ? 'off' : 'neutral'}>
      {row.status}
    </AdminStatusPill>
  ),
  facts: [
    {
      label: 'Creator',
      value: (row: AdminChallengeRow) => (
        <AdminUserLink id={row.creator_id} username={row.creator_username} />
      ),
    },
    { label: 'Players', value: (row: AdminChallengeRow) => row.participant_count },
    { label: 'Goal', value: (row: AdminChallengeRow) => formatGoalMinutes(row.goal_minutes) },
  ],
};

export default function AdminChallenges() {
  const [statusFilter, setStatusFilter] = useState('');
  const [actingId, setActingId] = useState<string | null>(null);

  const metricsQuery = useCommunityMetrics();
  const cancelMutation = useAdminCancelChallenge();

  const challengeFilters = useMemo(
    () => ({ status: statusFilter || null }),
    [statusFilter],
  );
  const grid = useAdminServerGrid({
    persistKey: 'admin-challenges-v2',
    defaultSort: CHALLENGE_DEFAULT_SORT,
    sortTypes: CHALLENGE_SORT_TYPES,
    resetPageDeps: [statusFilter],
  });
  const challengeApplied = useMemo(() => ({
    ...challengeFilters,
    page: grid.paginationModel.page,
    pageSize: grid.paginationModel.pageSize,
    ...grid.query,
  }), [challengeFilters, grid.paginationModel.page, grid.paginationModel.pageSize, grid.query]);

  const challengesQuery = useAdminChallenges(challengeApplied);
  const metrics = metricsQuery.data ?? null;
  const challenges = challengesQuery.data?.rows ?? [];
  const challengesTotal = challengesQuery.data?.total ?? 0;

  const error = getOptionalQueryErrorMessage(metricsQuery.error, 'Could not load community metrics.')
    ?? getOptionalQueryErrorMessage(challengesQuery.error, 'Could not load challenges.');

  const cancelChallenge = async (row: AdminChallengeRow) => {
    if (!window.confirm(`Cancel challenge ${row.id.slice(0, 8)}… (${row.status})?`)) return;
    setActingId(row.id);
    try {
      await cancelMutation.mutateAsync(row.id);
    } finally {
      setActingId(null);
    }
  };

  const challengeColumns = useMemo<GridColDef<AdminChallengeRow>[]>(() => [
    {
      field: 'title',
      headerName: 'Challenge',
      flex: 1.2,
      minWidth: 160,
      valueGetter: (_v, row) => formatAdminChallengeTitle(row),
      renderCell: ({ row }) => (
        <Link to={`/challenge/${row.id}`} className="admin-inline-link">
          {formatAdminChallengeTitle(row)}
        </Link>
      ),
    },
    {
      field: 'status',
      headerName: 'Status',
      width: 120,
      flex: 0,
      renderCell: ({ row }) => (
        <AdminStatusPill tone={row.status === 'active' ? 'on' : row.status === 'cancelled' ? 'off' : 'neutral'}>
          {row.status}
        </AdminStatusPill>
      ),
    },
    usernameColumn<AdminChallengeRow>('Creator', {
      field: 'creator_username',
      flex: 1,
      minWidth: 120,
      userIdField: 'creator_id',
    }),
    {
      field: 'goal_minutes',
      headerName: 'Goal',
      width: 96,
      flex: 0,
      valueGetter: (_v, row) => row.goal_minutes,
      valueFormatter: (value) => formatGoalMinutes(Number(value)),
    },
    {
      field: 'participant_count',
      headerName: 'Players',
      type: 'number',
      width: 88,
      flex: 0,
    },
    dateColumn('created_at', 'Created'),
    {
      field: 'actions',
      headerName: 'Actions',
      ...gridActionsColumn,
      width: 168,
      renderCell: ({ row }) => (
        <AdminGridActions>
          <AdminGridAction to={`/challenge/${row.id}`} onClick={(e) => e.stopPropagation()}>
            Open
          </AdminGridAction>
          {row.status === 'pending' || row.status === 'active' ? (
            <AdminGridAction
              variant="danger"
              disabled={actingId === row.id || cancelMutation.isPending}
              onClick={(e) => {
                e.stopPropagation();
                void cancelChallenge(row);
              }}
            >
              Cancel
            </AdminGridAction>
          ) : null}
        </AdminGridActions>
      ),
    },
  ], [actingId, cancelMutation.isPending]);

  return (
    <AdminSection
      className="admin-challenges"
      error={error}
      lead={(
        <>
          User and club challenges. Cancel a challenge that should not stay live. Edit official ones on{' '}
          <Link to="/admin/races">Slumber challenges</Link>.
        </>
      )}
    >
      {metrics ? (
        <div className="admin-metric-grid admin-metric-grid--dense">
          <AdminMetricCard label="Active challenges" value={metrics.active_challenges} sub="In progress" />
          <AdminMetricCard label="Pending challenges" value={metrics.pending_challenges} sub="Awaiting accept" />
          <AdminMetricCard
            label="Completed (30d)"
            value={metrics.completed_challenges_30d}
            sub="Finished recently"
          />
        </div>
      ) : metricsQuery.isLoading ? (
        <p className="admin-muted">Loading challenge metrics…</p>
      ) : null}

      <AdminCurrentChallenges limit={50} hideFooterLink />

      <div className="admin-quick-chips" role="group" aria-label="Challenge status">
        {['', 'active', 'pending', 'completed', 'cancelled'].map((status) => (
          <button
            key={status || 'all'}
            type="button"
            className={`admin-tab${statusFilter === status ? ' active' : ''}`}
            onClick={() => setStatusFilter(status)}
          >
            {status ? status : 'All'}
          </button>
        ))}
      </div>
      <AdminDataGrid
        persistKey="admin-challenges-v2"
        rows={challenges}
        columns={challengeColumns}
        mobileSummary={challengeMobileSummary}
        getRowId={(row) => row.id}
        loading={challengesQuery.isFetching}
        label="Challenges"
        {...grid.gridProps}
        serverPagination={{
          rowCount: challengesTotal,
          paginationModel: grid.paginationModel,
          onPaginationModelChange: grid.setPaginationModel,
        }}
      />
    </AdminSection>
  );
}
