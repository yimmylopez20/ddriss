'use client';

import { createColumnHelper, ColumnDef } from '@tanstack/react-table';
import { getStatusBadge } from '@core/components/table-utils/get-status-badge';
import TableRowActionGroup from '@core/components/table-utils/table-row-action-group';

export type Role = {
  role_id: number;
  role_name: string;
  status?: boolean | 0 | 1; 
  createdAt?: string;
  updatedAt?: string;
};


const columnHelper = createColumnHelper<Role>();

export const basicRoleColumns: ColumnDef<Role, any>[] = [
  columnHelper.accessor('role_name', {
    id: 'role_name',
    size: 320,
    header: 'Rol',
    cell: (info) => <>{info.getValue()}</>,
  }),

columnHelper.display({
  id: 'status',
  size: 160,
  header: 'Estado',
  cell: ({ row }) => {
    const s = row.original.status;
    const isActive = s === true || s === 1; 
    return getStatusBadge(isActive ? 'active' : 'inactive');
  },
}),


];
