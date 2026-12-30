import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { PostgrestError } from '@supabase/supabase-js';
import type { GridColDef, GridSortModel } from '@mui/x-data-grid';
import type { AdminRegionalCommunityRow } from '../../lib/admin';
import { isMissingAdminRpc } from '../../lib/adminRpc';
import { getOptionalQueryErrorMessage } from '../../lib/queryError';
import { useAdminServerGrid } from '../../hooks/useAdminServerGrid';
import type { AdminGridSortType } from '../../lib/adminGridQuery';
import {
  useAdminRegionalCommunities,
  useRegionalCommunityMetrics,
} from '../../hooks/useAdmin';
import AdminDataGrid from './AdminDataGrid';
import AdminGridAction from './AdminGridAction';
import AdminGridActions from './AdminGridActions';
import AdminMetricCard from './AdminMetricCard';
import AdminRegionalCommunityRoster from './AdminRegionalCommunityRoster';
import AdminSection from './AdminSection';
import { dateColumn } from './dateColumn';
import { gridActionsColumn } from './gridColumnHelpers';

const COMMUNITY_DEFAULT_SORT: GridSortModel = [{ field: 'member_count', sort: 'desc' }];
const COMMUNITY_SORT_TYPES: Record<string, AdminGridSortType> = {
  member_count: 'number',
  sharing_posts: 'number',
  active_members_7d: 'number',
  board_messages_7d: 'number',
  created_at: 'date',
};

function grainLabel(grain: string): string {
  if (grain === 'us_state') return 'US state';
  if (grain === 'country') return 'Country';
  return grain.replace(/_/g, ' ');
}

export default function AdminRegionalCommunities() {
  const [searchParams, setSearchParams] = useSearchParams();
  const communityId = searchParams.get('community');

  const openCommunity = useCallback((id: string) => {
    const next = new URLSearchParams(searchParams);
    if (communityId === id) next.delete('community');
    else next.set('community', id);
    setSearchParams(next);
  }, [communityId, searchParams, setSearchParams]);

  const closeCommunity = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('community');
    setSearchParams(next);
  };

  const metricsQuery = useRegionalCommunityMetrics();
  const missingMetrics = Boolean(
    metricsQuery.error
    && typeof metricsQuery.error === 'object'
    && isMissingAdminRpc(metricsQuery.error as PostgrestError, 'admin_get_regional_community_metrics'),
  );
  const grid = useAdminServerGrid({
    persistKey: 'admin-regional-communities-v1',
    defaultSort: COMMUNITY_DEFAULT_SORT,
    sortTypes: COMMUNITY_SORT_TYPES,
  });
  const applied = useMemo(() => ({
    page: grid.paginationModel.page,
    pageSize: grid.paginationModel.pageSize,
    ...grid.query,
  }), [grid.paginationModel.page, grid.paginationModel.pageSize, grid.query]);

  const listQuery = useAdminRegionalCommunities(applied, !missingMetrics);
  const missingList = Boolean(
    listQuery.error
    && typeof listQuery.error === 'object'
    && isMissingAdminRpc(listQuery.error as PostgrestError, 'admin_list_regional_communities'),
  );
  const metrics = metricsQuery.data ?? null;
  const rows = listQuery.data?.rows ?? [];
  const total = listQuery.data?.total ?? 0;

  const error = missingMetrics || missingList
    ? null
    : getOptionalQueryErrorMessage(metricsQuery.error, 'Could not load community metrics.')
      ?? getOptionalQueryErrorMessage(listQuery.error, 'Could not load communities.');

  const columns = useMemo<GridColDef<AdminRegionalCommunityRow>[]>(() => [
    {
      field: 'label',
      headerName: 'Place',
      flex: 1.2,
      minWidth: 160,
    },
    {
      field: 'grain',
      headerName: 'Grain',
      width: 110,
      flex: 0,
      valueGetter: (_v, row) => grainLabel(row.grain),
    },
    {
      field: 'member_count',
      headerName: 'Members',
      type: 'number',
      width: 100,
      flex: 0,
    },
    {
      field: 'sharing_posts',
      headerName: 'Sharing',
      type: 'number',
      width: 100,
      flex: 0,
    },
    {
      field: 'active_members_7d',
      headerName: 'Posted 7d',
      type: 'number',
      width: 110,
      flex: 0,
    },
    {
      field: 'board_messages_7d',
      headerName: 'Board 7d',
      type: 'number',
      width: 110,
      flex: 0,
    },
    dateColumn('created_at', 'Created'),
    {
      field: 'actions',
      headerName: 'Actions',
      ...gridActionsColumn,
      width: 120,
      renderCell: ({ row }) => (
        <AdminGridActions>
          <AdminGridAction
            onClick={(e) => {
              e.stopPropagation();
              openCommunity(row.id);
            }}
          >
            {communityId === row.id ? 'Close' : 'Members'}
          </AdminGridAction>
        </AdminGridActions>
      ),
    },
  ], [communityId, openCommunity]);

  const mobileSummary = useMemo(() => ({
    title: (row: AdminRegionalCommunityRow) => row.label,
    searchText: (row: AdminRegionalCommunityRow) => `${row.label} ${row.place_id} ${row.grain}`,
    facts: [
      { label: 'Members', value: (row: AdminRegionalCommunityRow) => row.member_count },
      { label: 'Sharing', value: (row: AdminRegionalCommunityRow) => row.sharing_posts },
      { label: 'Posted 7d', value: (row: AdminRegionalCommunityRow) => row.active_members_7d },
    ],
  }), []);

  return (
    <AdminSection
      className="admin-community"
      error={error}
      lead="Regional communities people confirmed. Click a place to see who is in it. Click it again to close."
    >
      {missingMetrics || missingList ? (
        <p className="admin-muted">Apply migration 254 to see regional community metrics.</p>
      ) : null}

      {metrics ? (
        <div className="admin-metric-grid admin-metric-grid--dense">
          <AdminMetricCard label="Communities" value={metrics.communities} sub="Places with members" />
          <AdminMetricCard
            label="Members"
            value={metrics.members}
            sub={`${metrics.joined_7d} joined in 7 days`}
          />
          <AdminMetricCard
            label="Sharing posts"
            value={metrics.sharing_posts}
            sub={metrics.members
              ? `${Math.round((metrics.sharing_posts / metrics.members) * 1000) / 10}% of members`
              : 'Off until a member turns it on'}
          />
          <AdminMetricCard
            label="Board messages"
            value={metrics.board_messages_7d}
            sub="Posted in 7 days"
          />
        </div>
      ) : metricsQuery.isLoading ? (
        <p className="admin-muted">Loading community metrics…</p>
      ) : null}

      {communityId ? (
        <AdminRegionalCommunityRoster communityId={communityId} onClose={closeCommunity} />
      ) : null}
      <AdminDataGrid
        persistKey="admin-regional-communities-v1"
        rows={rows}
        columns={columns}
        mobileSummary={mobileSummary}
        getRowId={(row) => row.id}
        loading={listQuery.isFetching}
        label="Communities"
        onRowClick={({ row }) => openCommunity(row.id)}
        getRowClassName={({ row }) => (row.id === communityId ? 'admin-grid-row--selected' : '')}
        sx={{ '& .MuiDataGrid-row': { cursor: 'pointer' } }}
        {...grid.gridProps}
        serverPagination={{
          rowCount: total,
          paginationModel: grid.paginationModel,
          onPaginationModelChange: grid.setPaginationModel,
        }}
      />
    </AdminSection>
  );
}
