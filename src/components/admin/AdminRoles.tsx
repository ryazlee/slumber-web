import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import type { AdminRoleDefinitionRow, RoleDefinitionDraft } from '../../lib/admin';
import { getOptionalQueryErrorMessage } from '../../lib/queryError';
import { useAdminCatalogForm } from '../../hooks/useAdminCatalogForm';
import { useAdminServerGrid } from '../../hooks/useAdminServerGrid';
import type { AdminGridSortType } from '../../lib/adminGridQuery';
import type { GridSortModel } from '@mui/x-data-grid';
import { useAdminRoleDefinitions, useDeleteAdminRole, useUpsertAdminRole } from '../../hooks/useAdmin';
import { buildAdminRoleColumns, roleMobileSummary } from './catalogGridColumns';
import AdminDataGrid from './AdminDataGrid';
import AdminListToolbar from './AdminListToolbar';
import AdminRoleBatchAdd from './AdminRoleBatchAdd';
import AdminRoleDefinitionForm from './AdminRoleDefinitionForm';
import AdminSection, { AdminTableSummary } from './AdminSection';
import { pluralCount } from './format';

const ROLE_DEFAULT_SORT: GridSortModel = [{ field: 'sort_order', sort: 'asc' }];
const ROLE_SORT_TYPES: Record<string, AdminGridSortType> = {
  usage_count: 'number',
  sort_order: 'number',
};

const EMPTY_DRAFT: RoleDefinitionDraft = {
  key: '',
  label: '',
  badge: '',
  ring_color: '#9B7EDE',
  badge_color: '',
  is_admin: false,
  assignable: true,
  sort_order: 0,
};

export default function AdminRoles() {
  const {
    draft,
    setDraft,
    editingId: editingKey,
    setEditingId: setEditingKey,
    formError,
    setFormError,
    showForm,
    closeForm,
    openCreate,
  } = useAdminCatalogForm(EMPTY_DRAFT);

  const grid = useAdminServerGrid({
    persistKey: 'admin-roles-v3',
    defaultSort: ROLE_DEFAULT_SORT,
    sortTypes: ROLE_SORT_TYPES,
  });
  const catalogFilters = useMemo(() => ({
    page: grid.paginationModel.page,
    pageSize: grid.paginationModel.pageSize,
    ...grid.query,
  }), [grid.paginationModel.page, grid.paginationModel.pageSize, grid.query]);

  const rolesQuery = useAdminRoleDefinitions(catalogFilters);
  const roles = rolesQuery.data?.rows ?? [];
  const rolesTotal = rolesQuery.data?.total ?? 0;
  const loading = rolesQuery.isLoading;
  const error = getOptionalQueryErrorMessage(rolesQuery.error, 'Could not load roles.');

  const [grantRole, setGrantRole] = useState<AdminRoleDefinitionRow | null>(null);

  const upsertMutation = useUpsertAdminRole();
  const deleteMutation = useDeleteAdminRole();
  const saving = upsertMutation.isPending || deleteMutation.isPending;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      await upsertMutation.mutateAsync(draft);
      closeForm();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Could not save role.');
    }
  };

  const handleEdit = (role: AdminRoleDefinitionRow) => {
    setGrantRole(null);
    setEditingKey(role.key);
    setDraft({
      key: role.key,
      label: role.label,
      badge: role.badge,
      ring_color: role.ring_color,
      badge_color: role.badge_color ?? '',
      is_admin: role.is_admin,
      assignable: role.assignable,
      sort_order: role.sort_order,
    });
    setFormError(null);
  };

  const handleDelete = async (role: AdminRoleDefinitionRow) => {
    if (role.usage_count > 0) {
      window.alert(`Cannot delete "${role.label}" — ${role.usage_count} user(s) still have this role. Remove it from users first.`);
      return;
    }
    if (!window.confirm(`Delete role "${role.label}"?`)) return;

    setFormError(null);
    try {
      await deleteMutation.mutateAsync(role.key);
      if (editingKey === role.key) closeForm();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Could not delete role.';
      setFormError(message.includes('role_in_use')
        ? 'This role is still assigned to users. Remove it from users first.'
        : message);
    }
  };

  const columns = useMemo(
    () => buildAdminRoleColumns({
      editingKey,
      onEdit: handleEdit,
      onCloseEdit: closeForm,
      onAddUsers: (role) => {
        closeForm();
        setGrantRole(role);
      },
      onDelete: (role) => { void handleDelete(role); },
    }),
    [editingKey, closeForm, handleEdit, handleDelete],
  );

  return (
    <AdminSection
      className="admin-roles"
      error={error}
      lead="Admin and avatar roles. Use Add users on a role to grant it to many people at once. The first role on a profile still sets the avatar ring."
    >
      <AdminListToolbar
        actions={(
          <button className="admin-button" type="button" onClick={() => {
            setGrantRole(null);
            openCreate();
          }}
          >
            + Add role
          </button>
        )}
      >
        <AdminTableSummary>
          {pluralCount(rolesTotal, 'role')}
          {' · click Edit to change'}
        </AdminTableSummary>
      </AdminListToolbar>

      {grantRole ? (
        <AdminRoleBatchAdd
          key={grantRole.key}
          role={grantRole}
          onClose={() => setGrantRole(null)}
        />
      ) : null}

      {showForm ? (
        <AdminRoleDefinitionForm
          draft={draft}
          editingKey={editingKey}
          saving={saving}
          formError={formError}
          onChange={setDraft}
          onSubmit={handleSubmit}
          onCancel={closeForm}
        />
      ) : null}

      {!loading && rolesTotal > 0 ? (
        <AdminDataGrid
          persistKey="admin-roles-v3"
          mobileSummary={roleMobileSummary}
          rows={roles}
          columns={columns}
          getRowId={(row) => row.key}
          loading={rolesQuery.isFetching}
          label="Roles"
          getRowClassName={(params) => (params.id === editingKey ? 'admin-grid-row-editing' : '')}
          {...grid.gridProps}
          serverPagination={{
            rowCount: rolesTotal,
            paginationModel: grid.paginationModel,
            onPaginationModelChange: grid.setPaginationModel,
          }}
        />
      ) : null}
      {!loading && rolesTotal === 0 ? (
        <p className="admin-muted">No roles yet.</p>
      ) : null}
      {loading ? <p className="admin-muted">Loading roles…</p> : null}
    </AdminSection>
  );
}
