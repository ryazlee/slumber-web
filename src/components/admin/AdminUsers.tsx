import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { type GridRowParams, type GridSortModel } from '@mui/x-data-grid';
import type { RecentUserRow, UserSearchFilters } from '../../lib/admin';
import { getOptionalQueryErrorMessage } from '../../lib/queryError';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useAdminServerGrid } from '../../hooks/useAdminServerGrid';
import type { AdminGridSortType } from '../../lib/adminGridQuery';
import { useAdminUserSearch, useHealthMetrics } from '../../hooks/useAdmin';
import { useAssignableRoles } from '../../hooks/useCatalog';
import { rangeForPreset } from '../../lib/analyticsRange';
import { getCachedRoleOptions } from '../../lib/userRoles';
import AdminDataGrid, { AdminGridSearchField } from './AdminDataGrid';
import AdminFilterBar, { AdminFilterField } from './AdminFilterBar';
import AdminGridAction from './AdminGridAction';
import AdminGridActions from './AdminGridActions';
import AdminListToolbar from './AdminListToolbar';
import AdminMetricCard from './AdminMetricCard';
import AdminSection, { AdminTableSummary } from './AdminSection';
import AdminSubsection from './AdminSubsection';
import AdminUserDetailPanel from './AdminUserDetailPanel';
import { pluralCount } from './format';
import { buildAdminUserSearchColumns, userMobileSummary } from './userGridColumns';

type QuickFilter = 'new' | 'premium' | 'never-posted' | 'inactive' | null;

const QUICK_FILTERS: { id: Exclude<QuickFilter, null>; label: string }[] = [
  { id: 'new', label: 'New this week' },
  { id: 'premium', label: 'Premium' },
  { id: 'never-posted', label: 'Never posted' },
  { id: 'inactive', label: 'Inactive 14d' },
];

const USER_DEFAULT_SORT: GridSortModel = [{ field: 'created_at', sort: 'desc' }];
const USER_SORT_TYPES: Record<string, AdminGridSortType> = {
  posts_count: 'number',
  friends_count: 'number',
  created_at: 'date',
  last_activity_at: 'date',
};

const QUICK_FILTER_LABEL: Record<Exclude<QuickFilter, null>, string> = {
  new: 'users who joined this week',
  premium: 'Premium users',
  'never-posted': 'users who have never posted',
  inactive: 'users with no post in 14 days',
};

function stubUser(id: string, username = '…'): RecentUserRow {
  return {
    id,
    username,
    created_at: '',
    user_roles: null,
    is_premium: false,
    posts_count: 0,
  };
}

export default function AdminUsers() {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlFilter = (QUICK_FILTERS.some((item) => item.id === searchParams.get('filter'))
    ? searchParams.get('filter')
    : null) as QuickFilter;
  const urlQuery = searchParams.get('q') ?? '';
  const urlUserId = searchParams.get('user');

  const [query, setQuery] = useState(urlQuery);
  const [roleFilter, setRoleFilter] = useState('');
  const [premiumOnly, setPremiumOnly] = useState(false);
  const [minPosts, setMinPosts] = useState('');
  const [joinedWithin, setJoinedWithin] = useState('');
  const [quickFilter, setQuickFilter] = useState<QuickFilter>(urlFilter);
  const searchRef = useRef<HTMLInputElement>(null);

  const debouncedQuery = useDebouncedValue(query);
  const debouncedMinPosts = useDebouncedValue(minPosts);

  const searchFilters = useMemo<Omit<UserSearchFilters, 'page' | 'pageSize'>>(() => ({
    query: debouncedQuery.trim() || undefined,
    role: roleFilter || null,
    premiumOnly: quickFilter === 'premium' ? true : premiumOnly,
    minPosts: quickFilter === 'never-posted'
      ? null
      : debouncedMinPosts === '' ? null : Number(debouncedMinPosts),
    maxPosts: quickFilter === 'never-posted' ? 0 : null,
    joinedWithinDays: quickFilter === 'new'
      ? 7
      : joinedWithin === '' ? null : Number(joinedWithin),
    inactiveDays: quickFilter === 'inactive' ? 14 : null,
  }), [debouncedQuery, roleFilter, premiumOnly, debouncedMinPosts, joinedWithin, quickFilter]);

  const grid = useAdminServerGrid({
    persistKey: 'admin-users-v2',
    defaultSort: USER_DEFAULT_SORT,
    sortTypes: USER_SORT_TYPES,
    resetPageDeps: [debouncedQuery, roleFilter, premiumOnly, debouncedMinPosts, joinedWithin, quickFilter],
  });
  const appliedFilters = useMemo(() => ({
    ...searchFilters,
    page: grid.paginationModel.page,
    pageSize: grid.paginationModel.pageSize,
    ...grid.query,
  }), [searchFilters, grid.paginationModel.page, grid.paginationModel.pageSize, grid.query]);

  const rolesQuery = useAssignableRoles();
  const roleOptions = rolesQuery.data ?? getCachedRoleOptions();
  const usersQuery = useAdminUserSearch(appliedFilters);
  const standingRange = useMemo(() => rangeForPreset('today'), []);
  const healthQuery = useHealthMetrics(standingRange);
  const activation = healthQuery.data?.activation;

  const users = usersQuery.data?.rows ?? [];
  const usersTotal = usersQuery.data?.total ?? 0;
  const searching = usersQuery.isFetching;
  const error = getOptionalQueryErrorMessage(usersQuery.error, 'Could not load users.');

  const [selectedUser, setSelectedUser] = useState<RecentUserRow | null>(null);
  const [detailHistory, setDetailHistory] = useState<RecentUserRow[]>([]);

  const hasFilters = Boolean(query || roleFilter || premiumOnly || minPosts || joinedWithin || quickFilter);

  useEffect(() => {
    searchRef.current?.focus();
  }, []);

  useEffect(() => {
    setQuickFilter(urlFilter);
  }, [urlFilter]);

  useEffect(() => {
    setQuery(urlQuery);
  }, [urlQuery]);

  const writeSearchParams = (filter: QuickFilter, nextQuery = query, userId = urlUserId) => {
    const params = new URLSearchParams();
    const trimmed = nextQuery.trim();
    if (trimmed) params.set('q', trimmed);
    if (filter) params.set('filter', filter);
    if (userId) params.set('user', userId);
    setSearchParams(params);
  };

  const setUserParam = useCallback((userId: string | null) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (userId) next.set('user', userId);
      else next.delete('user');
      return next;
    }, { replace: true });
  }, [setSearchParams]);

  const resetFilters = () => {
    setQuery('');
    setRoleFilter('');
    setPremiumOnly(false);
    setMinPosts('');
    setJoinedWithin('');
    setQuickFilter(null);
    setSearchParams((prev) => {
      const user = prev.get('user');
      const params = new URLSearchParams();
      if (user) params.set('user', user);
      return params;
    });
  };

  const closeDetail = useCallback(() => {
    setSelectedUser(null);
    setDetailHistory([]);
    setUserParam(null);
  }, [setUserParam]);

  const goBack = useCallback(() => {
    setDetailHistory((history) => {
      const prev = history[history.length - 1] ?? null;
      setSelectedUser(prev);
      setUserParam(prev?.id ?? null);
      return history.slice(0, -1);
    });
  }, [setUserParam]);

  const openDetail = useCallback((user: RecentUserRow, fromGraph = false) => {
    if (fromGraph) {
      setSelectedUser((current) => {
        if (current && current.id !== user.id) {
          setDetailHistory((history) => [...history, current]);
        }
        return user;
      });
    } else {
      setDetailHistory([]);
      setSelectedUser(user);
    }
    setUserParam(user.id);
  }, [setUserParam]);

  // Deep link: /admin/users?user=<id> opens the detail panel.
  useEffect(() => {
    if (!urlUserId) return;
    setSelectedUser((current) => {
      if (current?.id === urlUserId) {
        const known = users.find((row) => row.id === urlUserId);
        if (known && (current.username === '…' || !current.created_at)) return known;
        return current;
      }
      const known = users.find((row) => row.id === urlUserId);
      setDetailHistory([]);
      return known ?? stubUser(urlUserId);
    });
  }, [urlUserId, users]);

  const openConnectedUser = (user: { id: string; username: string }) => {
    if (selectedUser?.id === user.id) return;
    const known = users.find((row) => row.id === user.id);
    openDetail(known ?? stubUser(user.id, user.username), true);
  };

  const toggleQuickFilter = (next: QuickFilter) => {
    const value = quickFilter === next ? null : next;
    setQuickFilter(value);
    writeSearchParams(value);
  };

  const columns = useMemo(
    () => buildAdminUserSearchColumns({
      renderActions: ({ row }) => (
        <AdminGridActions>
          <AdminGridAction
            onClick={(e) => {
              e.stopPropagation();
              openDetail(row);
            }}
          >
            Open
          </AdminGridAction>
        </AdminGridActions>
      ),
    }),
    [openDetail],
  );

  const handleRowClick = (params: GridRowParams<RecentUserRow>) => {
    if (selectedUser?.id === params.id) {
      closeDetail();
    } else {
      openDetail(params.row);
    }
  };

  return (
    <AdminSection
      className="admin-users"
      error={error}
      lead="Search anyone, or tap a chip to slice the list. Active chips toggle off — or use All users."
    >
      {activation ? (
        <AdminSubsection title="Not posting">
          <div className="admin-metric-grid admin-metric-grid--dense">
            <AdminMetricCard
              label="Inactive posters"
              value={activation.inactive_posters}
              sub="No post in 14 days"
              to="/admin/users?filter=inactive"
            />
            <AdminMetricCard
              label="Never posted"
              value={activation.never_posted_total}
              sub="Accounts with zero sleep logs"
              to="/admin/users?filter=never-posted"
            />
          </div>
        </AdminSubsection>
      ) : healthQuery.isLoading ? (
        <p className="admin-muted">Loading account metrics…</p>
      ) : null}

      <AdminFilterBar
        showReset={hasFilters}
        onReset={resetFilters}
      >
        <AdminFilterField label="Role" htmlFor="user-role">
          <select
            id="user-role"
            className="admin-input admin-input-select"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="">Any role</option>
            {roleOptions.map((opt) => (
              <option key={opt.key} value={opt.key}>{opt.label}</option>
            ))}
          </select>
        </AdminFilterField>
        <AdminFilterField label="Joined" htmlFor="user-joined">
          <select
            id="user-joined"
            className="admin-input admin-input-select"
            value={quickFilter === 'new' ? '7' : joinedWithin}
            onChange={(e) => {
              setQuickFilter(null);
              writeSearchParams(null);
              setJoinedWithin(e.target.value);
            }}
          >
            <option value="">Any time</option>
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
          </select>
        </AdminFilterField>
        <AdminFilterField label="Min posts" htmlFor="user-min-posts">
          <input
            id="user-min-posts"
            className="admin-input"
            type="number"
            min={0}
            placeholder="0"
            value={minPosts}
            onChange={(e) => setMinPosts(e.target.value)}
            disabled={quickFilter === 'never-posted'}
          />
        </AdminFilterField>
      </AdminFilterBar>

      <div className="admin-quick-chips" role="group" aria-label="Quick filters">
        <button
          type="button"
          className={`admin-tab${quickFilter == null ? ' active' : ''}`}
          onClick={() => {
            if (quickFilter != null) toggleQuickFilter(quickFilter);
          }}
        >
          All users
        </button>
        {QUICK_FILTERS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            className={`admin-tab${quickFilter === id ? ' active' : ''}`}
            onClick={() => toggleQuickFilter(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {quickFilter ? (
        <div className="admin-filter-active">
          <span>Showing {QUICK_FILTER_LABEL[quickFilter]}.</span>
          <button
            type="button"
            className="admin-button admin-button-ghost admin-button-sm"
            onClick={() => toggleQuickFilter(quickFilter)}
          >
            Show all users
          </button>
        </div>
      ) : null}

      <AdminListToolbar>
        <AdminTableSummary>
          {pluralCount(usersTotal, 'user')}
          {selectedUser ? ' · click a row to close detail' : ' · click a row for user detail'}
          {' · '}
          <Link to="/admin/premium">Grant Premium</Link>
        </AdminTableSummary>
      </AdminListToolbar>

      {selectedUser ? (
        <AdminUserDetailPanel
          user={selectedUser}
          onClose={closeDetail}
          onOpenUser={openConnectedUser}
          onBack={detailHistory.length > 0 ? goBack : undefined}
          backLabel={
            detailHistory.length > 0
              ? `Back to @${detailHistory[detailHistory.length - 1].username}`
              : undefined
          }
        />
      ) : null}

      <AdminDataGrid
        persistKey="admin-users-v2"
        rows={users}
        columns={columns}
        mobileSummary={userMobileSummary}
        search={(
          <AdminGridSearchField
            id="user-search"
            label="Search"
            inputRef={searchRef}
            placeholder="Username or email — updates as you type"
            value={query}
            onChange={setQuery}
            note={searching ? <span className="admin-muted admin-filter-note">Updating…</span> : null}
          />
        )}
        getRowId={(row) => row.id}
        loading={searching}
        label="Users"
        onRowClick={handleRowClick}
        getRowClassName={(params) => (params.id === selectedUser?.id ? 'admin-grid-row-editing' : '')}
        {...grid.gridProps}
        serverPagination={{
          rowCount: usersTotal,
          paginationModel: grid.paginationModel,
          onPaginationModelChange: grid.setPaginationModel,
        }}
        initialState={{
          columns: { columnVisibilityModel: { id: false } },
        }}
      />
    </AdminSection>
  );
}
