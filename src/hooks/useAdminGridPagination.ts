import { useState } from 'react';
import type { GridPaginationModel } from '@mui/x-data-grid';
import { ADMIN_DEFAULT_PAGE_SIZE } from '../lib/adminPagination';

export function useAdminGridPagination(
  resetDeps: readonly unknown[] = [],
  initialPageSize = ADMIN_DEFAULT_PAGE_SIZE,
) {
  const [paginationModel, setPaginationModel] = useState<GridPaginationModel>({
    page: 0,
    pageSize: initialPageSize,
  });

  // Reset during render so the query that fires uses page 0, not the previous page.
  const resetKey = JSON.stringify(resetDeps);
  const [seenResetKey, setSeenResetKey] = useState(resetKey);
  if (seenResetKey !== resetKey) {
    setSeenResetKey(resetKey);
    setPaginationModel((current) => (current.page === 0 ? current : { ...current, page: 0 }));
  }

  const page = seenResetKey === resetKey ? paginationModel.page : 0;
  const model = page === paginationModel.page ? paginationModel : { ...paginationModel, page };

  return { paginationModel: model, setPaginationModel };
}
