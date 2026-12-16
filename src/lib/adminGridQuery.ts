import type { GridFilterModel, GridSortModel } from '@mui/x-data-grid';

/** Column filters and the toolbar quick filter, applied in SQL across the full list. */
export type AdminGridServerFilter = {
  logic: 'and' | 'or';
  items: {
    field: string;
    operator: string;
    value: string | string[] | null;
  }[];
  quick: string[];
  /** IANA zone so toolbar search can match the dates shown in the grid. */
  timeZone?: string;
};

export type AdminGridSortType = 'text' | 'number' | 'date';

export type AdminServerGridParams = {
  sortBy?: string | null;
  sortDir?: 'asc' | 'desc' | null;
  sortType?: AdminGridSortType | null;
  gridFilter?: AdminGridServerFilter;
};

export const EMPTY_ADMIN_GRID_FILTER: AdminGridServerFilter = {
  logic: 'and',
  items: [],
  quick: [],
};

export function adminGridRpcArgs(filters: AdminServerGridParams = {}) {
  return {
    p_sort_by: filters.sortBy || null,
    p_sort_dir: filters.sortDir || null,
    p_sort_type: filters.sortType || null,
    p_filters: filters.gridFilter ?? EMPTY_ADMIN_GRID_FILTER,
  };
}

function scalarFilterValue(value: unknown): string {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? '' : value.toISOString();
  }
  return String(value).trim();
}

/** MUI filter model → the jsonb payload `admin_grid_matches` understands. */
export function gridFilterFromModel(model: GridFilterModel): AdminGridServerFilter {
  const items: AdminGridServerFilter['items'] = [];
  for (const item of model.items) {
    if (!item.field || !item.operator) continue;
    const operator = String(item.operator);
    if (operator === 'isEmpty' || operator === 'isNotEmpty') {
      items.push({ field: item.field, operator, value: null });
      continue;
    }
    if (Array.isArray(item.value)) {
      const values = item.value.map((value) => scalarFilterValue(value)).filter(Boolean);
      if (values.length === 0) continue;
      items.push({ field: item.field, operator, value: values });
      continue;
    }
    const value = item.value == null ? '' : scalarFilterValue(item.value);
    if (value === '') continue;
    items.push({ field: item.field, operator, value });
  }
  const quick = (model.quickFilterValues ?? [])
    .map((value) => String(value).trim())
    .filter(Boolean);
  let timeZone: string | undefined;
  try {
    timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
  } catch {
    timeZone = undefined;
  }
  return {
    logic: model.logicOperator === 'or' ? 'or' : 'and',
    items,
    quick,
    timeZone,
  };
}

export function sortFromGridModel(
  model: GridSortModel,
  sortTypes: Record<string, AdminGridSortType>,
): { sortBy: string | null; sortDir: 'asc' | 'desc'; sortType: AdminGridSortType } {
  const first = model.find((entry) => entry.field && entry.sort);
  if (!first?.field || !first.sort) {
    return { sortBy: null, sortDir: 'desc', sortType: 'text' };
  }
  return {
    sortBy: first.field,
    sortDir: first.sort,
    sortType: sortTypes[first.field] ?? 'text',
  };
}
