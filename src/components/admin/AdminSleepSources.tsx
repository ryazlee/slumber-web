import { useEffect, useMemo, useRef, useState } from 'react';
import { type GridFilterModel, type GridSortModel } from '@mui/x-data-grid';
import type {
  SleepSourceFilters,
  SleepSourceKind,
  SleepSourceServerFilter,
  SleepSourceSortField,
} from '../../lib/admin';
import { getOptionalQueryErrorMessage } from '../../lib/queryError';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { usePaginatedFilters } from '../../hooks/usePaginatedFilters';
import { useAdminSleepSources } from '../../hooks/useAdmin';
import AdminDataGrid, { AdminGridSearchField } from './AdminDataGrid';
import AdminFilterBar, { AdminFilterField } from './AdminFilterBar';
import AdminListToolbar from './AdminListToolbar';
import AdminSection, { AdminTableSummary } from './AdminSection';
import { pluralCount } from './format';
import { buildSleepSourceColumns, sleepSourceMobileSummary } from './sleepSourceGridColumns';

type SeenWithin = '' | '7' | '30' | '90';

const SORT_FIELDS = new Set<SleepSourceSortField>([
  'source_device',
  'posts_count',
  'users_count',
  'first_seen',
  'last_seen',
  'share',
]);

function startDateForSeenWithin(days: SeenWithin): string | null {
  if (!days) return null;
  const n = Number(days);
  if (!Number.isFinite(n) || n <= 0) return null;
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - (n - 1));
  return d.toISOString().slice(0, 10);
}

function toServerFilter(model: GridFilterModel): SleepSourceServerFilter {
  const items: SleepSourceServerFilter['items'] = [];
  for (const item of model.items) {
    if (!item.field || !item.operator) continue;
    const operator = String(item.operator);
    if (operator === 'isEmpty' || operator === 'isNotEmpty') {
      items.push({ field: item.field, operator, value: null });
      continue;
    }
    if (Array.isArray(item.value)) {
      const values = item.value.map((value) => String(value).trim()).filter(Boolean);
      if (values.length === 0) continue;
      items.push({ field: item.field, operator, value: values });
      continue;
    }
    if (item.value == null || String(item.value).trim() === '') continue;
    items.push({ field: item.field, operator, value: String(item.value).trim() });
  }
  const quick = (model.quickFilterValues ?? [])
    .map((value) => String(value).trim())
    .filter(Boolean);
  return {
    logic: model.logicOperator === 'or' ? 'or' : 'and',
    items,
    quick,
  };
}

function sortFromModel(model: GridSortModel): {
  sortBy: SleepSourceSortField;
  sortDir: 'asc' | 'desc';
} {
  const first = model[0];
  const field = first?.field;
  const sortBy = field && SORT_FIELDS.has(field as SleepSourceSortField)
    ? (field as SleepSourceSortField)
    : 'posts_count';
  const sortDir = first?.sort === 'asc' ? 'asc' : 'desc';
  return { sortBy, sortDir };
}

export default function AdminSleepSources() {
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<SleepSourceKind | ''>('');
  const [seenWithin, setSeenWithin] = useState<SeenWithin>('');
  const [sortModel, setSortModel] = useState<GridSortModel>([
    { field: 'posts_count', sort: 'desc' },
  ]);
  const [filterModel, setFilterModel] = useState<GridFilterModel>({ items: [] });
  const searchRef = useRef<HTMLInputElement>(null);

  const debouncedQuery = useDebouncedValue(query);
  const debouncedFilterModel = useDebouncedValue(filterModel);
  const gridFilter = useMemo(() => toServerFilter(debouncedFilterModel), [debouncedFilterModel]);
  const { sortBy, sortDir } = useMemo(() => sortFromModel(sortModel), [sortModel]);
  const start = useMemo(() => startDateForSeenWithin(seenWithin), [seenWithin]);

  const searchFilters = useMemo<Omit<SleepSourceFilters, 'page' | 'pageSize'>>(() => ({
    query: debouncedQuery.trim() || undefined,
    kind: kind || null,
    start,
    end: null,
    sortBy,
    sortDir,
    gridFilter,
  }), [debouncedQuery, kind, start, sortBy, sortDir, gridFilter]);

  const { paginationModel, setPaginationModel, filters: appliedFilters } = usePaginatedFilters(
    searchFilters,
    [debouncedQuery, kind, seenWithin, sortBy, sortDir, gridFilter],
  );

  const sourcesQuery = useAdminSleepSources(appliedFilters);
  const rows = sourcesQuery.data?.rows ?? [];
  const total = sourcesQuery.data?.total ?? 0;
  const searching = sourcesQuery.isFetching;
  const error = getOptionalQueryErrorMessage(sourcesQuery.error, 'Could not load sleep sources.');
  const hasColumnFilters = filterModel.items.some((item) => {
    if (!item.field || !item.operator) return false;
    if (item.operator === 'isEmpty' || item.operator === 'isNotEmpty') return true;
    if (Array.isArray(item.value)) return item.value.length > 0;
    return item.value != null && String(item.value).trim() !== '';
  });
  const hasFilters = Boolean(
    query || kind || seenWithin || hasColumnFilters || (filterModel.quickFilterValues?.length ?? 0) > 0,
  );

  useEffect(() => {
    searchRef.current?.focus();
  }, []);

  const resetFilters = () => {
    setQuery('');
    setKind('');
    setSeenWithin('');
    setFilterModel({ items: [] });
  };

  const columns = useMemo(() => buildSleepSourceColumns(), []);

  return (
    <AdminSection
      className="admin-sleep-sources"
      error={error}
      lead="One row per stored source_device. Search, kind, date, column filters, and column sort all run on the server."
    >
      <AdminFilterBar showReset={hasFilters} onReset={resetFilters}>
        <AdminFilterField label="Kind" htmlFor="sleep-source-kind">
          <select
            id="sleep-source-kind"
            className="admin-input admin-input-select"
            value={kind}
            onChange={(e) => setKind(e.target.value as SleepSourceKind | '')}
          >
            <option value="">Any kind</option>
            <option value="wearable">Wearable</option>
            <option value="manual">Manual</option>
          </select>
        </AdminFilterField>
        <AdminFilterField label="Seen within" htmlFor="sleep-source-seen">
          <select
            id="sleep-source-seen"
            className="admin-input admin-input-select"
            value={seenWithin}
            onChange={(e) => setSeenWithin(e.target.value as SeenWithin)}
          >
            <option value="">Any time</option>
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
          </select>
        </AdminFilterField>
      </AdminFilterBar>

      <div className="admin-quick-chips" role="group" aria-label="Quick filters">
        <button
          type="button"
          className={`admin-tab${kind === '' ? ' active' : ''}`}
          onClick={() => setKind('')}
        >
          All sources
        </button>
        <button
          type="button"
          className={`admin-tab${kind === 'wearable' ? ' active' : ''}`}
          onClick={() => setKind(kind === 'wearable' ? '' : 'wearable')}
        >
          Wearable
        </button>
        <button
          type="button"
          className={`admin-tab${kind === 'manual' ? ' active' : ''}`}
          onClick={() => setKind(kind === 'manual' ? '' : 'manual')}
        >
          Manual
        </button>
      </div>

      <AdminListToolbar>
        <AdminTableSummary>
          {pluralCount(total, 'source')}
          {' · filters and sort run on the server'}
        </AdminTableSummary>
      </AdminListToolbar>

      <AdminDataGrid
        persistKey="admin-sleep-sources-v1"
        rows={rows}
        columns={columns}
        mobileSummary={sleepSourceMobileSummary}
        search={(
          <AdminGridSearchField
            id="sleep-source-search"
            label="Search"
            inputRef={searchRef}
            placeholder="Apple Watch, Whoop, com.ouraring… — updates as you type"
            value={query}
            onChange={setQuery}
            note={searching ? <span className="admin-muted admin-filter-note">Updating…</span> : null}
          />
        )}
        getRowId={(row) => row.source_device}
        loading={searching}
        label="Sleep sources"
        filterMode="server"
        filterModel={filterModel}
        onFilterModelChange={setFilterModel}
        sortingMode="server"
        sortModel={sortModel}
        onSortModelChange={setSortModel}
        slotProps={{
          toolbar: { showQuickFilter: false },
        }}
        serverPagination={{
          rowCount: total,
          paginationModel,
          onPaginationModelChange: setPaginationModel,
        }}
        initialState={{
          sorting: { sortModel: [{ field: 'posts_count', sort: 'desc' }] },
          columns: { columnVisibilityModel: { raw_source: false } },
        }}
      />
    </AdminSection>
  );
}
