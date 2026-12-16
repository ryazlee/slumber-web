import { useCallback, useMemo, useRef, useState } from 'react';
import type { GridFilterModel, GridPaginationModel, GridSortModel } from '@mui/x-data-grid';
import { useDebouncedValue } from './useDebouncedValue';
import { useAdminGridPagination } from './useAdminGridPagination';
import { ADMIN_SEARCH_DEBOUNCE_MS } from '../lib/adminSearch';
import { ADMIN_DEFAULT_PAGE_SIZE, ADMIN_SERVER_GRID_PAGE_SIZE_OPTIONS } from '../lib/adminPagination';
import { loadAdminGridState } from '../lib/adminGridState';
import {
  gridFilterFromModel,
  sortFromGridModel,
  type AdminGridSortType,
  type AdminServerGridParams,
} from '../lib/adminGridQuery';

const EMPTY_FILTER: GridFilterModel = { items: [] };

function sameModel(a: unknown, b: unknown) {
  return JSON.stringify(a) === JSON.stringify(b);
}

function storedPageSize(persistKey?: string) {
  if (!persistKey) return ADMIN_DEFAULT_PAGE_SIZE;
  const size = loadAdminGridState(persistKey)?.pagination?.paginationModel?.pageSize;
  return ADMIN_SERVER_GRID_PAGE_SIZE_OPTIONS.includes(size as (typeof ADMIN_SERVER_GRID_PAGE_SIZE_OPTIONS)[number])
    ? size!
    : ADMIN_DEFAULT_PAGE_SIZE;
}

/**
 * Server list state for an admin DataGrid: page, sort, and column/quick filters.
 * Filter changes are debounced. Page resets when the query actually changes.
 * `resetModelDeps` clears sort and filters (tab switches).
 */
export function useAdminServerGrid({
  defaultSort,
  sortTypes = {},
  resetPageDeps = [],
  resetModelDeps = [],
  persistKey,
}: {
  defaultSort: GridSortModel;
  sortTypes?: Record<string, AdminGridSortType>;
  resetPageDeps?: readonly unknown[];
  resetModelDeps?: readonly unknown[];
  persistKey?: string;
}) {
  const [sortModel, setSortModelState] = useState<GridSortModel>(defaultSort);
  const [filterModel, setFilterModelState] = useState<GridFilterModel>(EMPTY_FILTER);
  const defaultSortRef = useRef(defaultSort);
  defaultSortRef.current = defaultSort;

  const modelKey = JSON.stringify(resetModelDeps);
  const [seenModelKey, setSeenModelKey] = useState(modelKey);
  const resetting = seenModelKey !== modelKey;
  if (resetting) {
    setSeenModelKey(modelKey);
    setFilterModelState(EMPTY_FILTER);
    setSortModelState(defaultSortRef.current);
  }

  const activeFilterModel = resetting ? EMPTY_FILTER : filterModel;
  const activeSortModel = resetting ? defaultSortRef.current : sortModel;
  const debouncedFilterModel = useDebouncedValue(
    activeFilterModel,
    ADMIN_SEARCH_DEBOUNCE_MS,
    modelKey,
  );
  const gridFilter = useMemo(
    () => gridFilterFromModel(debouncedFilterModel),
    [debouncedFilterModel],
  );
  const sort = useMemo(
    () => sortFromGridModel(activeSortModel, sortTypes),
    [activeSortModel, sortTypes],
  );
  const filterKey = JSON.stringify(gridFilter);
  const pageResetKey = JSON.stringify(resetPageDeps);

  const { paginationModel, setPaginationModel: setPage } = useAdminGridPagination(
    [pageResetKey, sort.sortBy, sort.sortDir, filterKey],
    storedPageSize(persistKey),
  );

  const setPaginationModel = useCallback((model: GridPaginationModel) => {
    setPage((current) => (
      current.page === model.page && current.pageSize === model.pageSize ? current : model
    ));
  }, [setPage]);

  const onFilterModelChange = useCallback((model: GridFilterModel) => {
    setFilterModelState((current) => (sameModel(current, model) ? current : model));
  }, []);

  const onSortModelChange = useCallback((model: GridSortModel) => {
    setSortModelState((current) => (sameModel(current, model) ? current : model));
  }, []);

  const query = useMemo<AdminServerGridParams>(() => ({
    sortBy: sort.sortBy,
    sortDir: sort.sortDir,
    sortType: sort.sortType,
    gridFilter,
  }), [sort.sortBy, sort.sortDir, sort.sortType, gridFilter]);

  const gridProps = {
    filterMode: 'server' as const,
    sortingMode: 'server' as const,
    filterModel: activeFilterModel,
    onFilterModelChange,
    sortModel: activeSortModel,
    onSortModelChange,
  };

  return { paginationModel, setPaginationModel, query, gridProps };
}
