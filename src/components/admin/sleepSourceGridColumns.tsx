import type { GridColDef } from '@mui/x-data-grid';
import type { SleepSourceRow } from '../../lib/admin';
import { formatSourceDeviceName } from '../../lib/deviceDisplayNames';
import AdminCopyButton from './AdminCopyButton';
import { formatNumber, formatWhen } from './format';
import {
  AdminStatusPill,
  loggedAtColumn,
  type AdminMobileSummary,
} from './gridColumnHelpers';

export const sleepSourceMobileSummary: AdminMobileSummary = {
  title: (row: SleepSourceRow) => formatSourceDeviceName(row.source_device) || row.source_device,
  searchText: (row: SleepSourceRow) => [row.source_device, formatSourceDeviceName(row.source_device)].join(' '),
  status: (row: SleepSourceRow) => (
    <AdminStatusPill tone={row.is_manual ? 'neutral' : 'on'}>
      {row.is_manual ? 'Manual' : 'Wearable'}
    </AdminStatusPill>
  ),
  facts: [
    { label: 'Posts', value: (row: SleepSourceRow) => formatNumber(Number(row.posts_count ?? 0)) },
    { label: 'Users', value: (row: SleepSourceRow) => formatNumber(Number(row.users_count ?? 0)) },
    {
      label: 'Share',
      value: (row: SleepSourceRow) => `${Number(row.share ?? 0).toFixed(1)}%`,
    },
    {
      label: 'Last seen',
      value: (row: SleepSourceRow) => (row.last_seen ? formatWhen(row.last_seen) : '—'),
    },
  ],
};

export function buildSleepSourceColumns(): GridColDef<SleepSourceRow>[] {
  return [
    {
      field: 'source_device',
      headerName: 'Source',
      flex: 1.4,
      minWidth: 180,
      valueGetter: (_value, row) => formatSourceDeviceName(row.source_device) || row.source_device,
      renderCell: ({ row, value }) => (
        <span className="admin-id-cell">
          <span title={row.source_device}>{String(value ?? row.source_device)}</span>
          {row.source_device && row.source_device !== 'Unknown' ? (
            <AdminCopyButton value={row.source_device} />
          ) : null}
        </span>
      ),
    },
    {
      field: 'kind',
      headerName: 'Kind',
      width: 110,
      flex: 0,
      sortable: false,
      valueGetter: (_value, row) => (row.is_manual ? 'Manual' : 'Wearable'),
      renderCell: ({ row }) => (
        <AdminStatusPill tone={row.is_manual ? 'neutral' : 'on'}>
          {row.is_manual ? 'Manual' : 'Wearable'}
        </AdminStatusPill>
      ),
    },
    {
      field: 'posts_count',
      headerName: 'Posts',
      type: 'number',
      width: 96,
      flex: 0,
      valueGetter: (_value, row) => Number(row.posts_count ?? 0),
    },
    {
      field: 'users_count',
      headerName: 'Users',
      type: 'number',
      width: 96,
      flex: 0,
      valueGetter: (_value, row) => Number(row.users_count ?? 0),
    },
    {
      field: 'share',
      headerName: 'Share',
      type: 'number',
      width: 96,
      flex: 0,
      valueGetter: (_value, row) => Number(row.share ?? 0),
      valueFormatter: (value) => `${Number(value ?? 0).toFixed(1)}%`,
    },
    loggedAtColumn<SleepSourceRow>('first_seen', 'First seen', { width: 160 }),
    loggedAtColumn<SleepSourceRow>('last_seen', 'Last seen', { width: 160 }),
    {
      field: 'raw_source',
      headerName: 'Raw value',
      flex: 1,
      minWidth: 160,
      sortable: false,
      valueGetter: (_value, row) => row.source_device,
      renderCell: ({ value }) => (
        <code className="admin-code" title={String(value ?? '')}>{String(value ?? '')}</code>
      ),
    },
  ];
}
