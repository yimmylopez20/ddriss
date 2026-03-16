'use client';

import { createColumnHelper, type ColumnDef } from '@tanstack/react-table';
import TableRowActionGroup from '@core/components/table-utils/table-row-action-group';
import type { Branch } from '@/services/branchService';
import { useAuth } from '@/contexts/AuthContext';

const ch = createColumnHelper<Branch>();

const matchExactCI = (cellVal: unknown, filterVal: unknown) => {
  const cell = String(cellVal ?? '').toLowerCase();
  if (Array.isArray(filterVal)) {
    const arr = filterVal as unknown[];
    if (!arr.length) return true;
    return arr.some((v) => String(v ?? '').toLowerCase() === cell);
  }
  return String(filterVal ?? '').toLowerCase() === cell;
};

function StatusCell({ value }: { value: boolean | number }) {
  const active = value === 1 || value === true;
  return (
    <span className="inline-flex items-center gap-2 text-sm font-medium">
      <span
        className={`inline-block size-2.5 rounded-full ${
          active ? 'bg-green-dark' : 'bg-rose-500'
        }`}
      />
      <span className={active ? 'text-green-dark' : 'text-rose-600'}>
        {active ? 'Activo' : 'Inactivo'}
      </span>
    </span>
  );
}

function ActionsCell({ row, meta }: { row: any; meta: any }) {
  const forbiddenActionRoles = ['Auxiliar de bodega'];
  const { user } = useAuth();
  const metaRole = (meta as any)?.userRole;
  const userRole = metaRole ?? user?.role_name;
  const showActions = userRole ? !forbiddenActionRoles.includes(userRole) : false;

  if (!showActions) return null;

  const isDistrict = Number(row.original.branch_type_id) === 2;

  return (
    <TableRowActionGroup
      onEdit={() => (meta as any)?.handleEditRow?.(row.original)}
      onActivate={
        !row.original.status
          ? () => (meta as any)?.handleActivateRow?.(row.original)
          : undefined
      }
      onDelete={() => (meta as any)?.handleDeleteRow?.(row.original)}
      deletePopoverTitle={isDistrict ? 'Desactivar distrito' : 'Desactivar sede'}
      deletePopoverDescription={`¿Seguro que quieres desactivar ${
        isDistrict ? 'el distrito' : 'la sede'
      } "${row.original.branch_name}"?`}
    />
  );
}

export default function branchColumns(userRoleName?: string): ColumnDef<Branch, any>[] {
  const cols: ColumnDef<Branch, any>[] = [
    ch.accessor('branch_name', {
      id: 'branch_name',
      header: 'Sede',
      size: 260,
      cell: (info) => <span className="font-medium">{info.getValue()}</span>,
    }),
    ch.display({
      id: 'branch_type',
      header: 'Tipo',
      size: 160,
      cell: ({ row }) =>
        row.original.branch_type?.branch_type ?? `#${row.original.branch_type_id}`,
      filterFn: (row, columnId, value) => {
        if (!value) return true;
        const id = row.original.branch_type_id;
        const label = String(row.getValue(columnId) ?? '').toLowerCase();

        if (Array.isArray(value) && value.length) {
          const ids = value.filter((v: unknown) => typeof v === 'number') as number[];
          if (ids.length && typeof id === 'number') return ids.includes(id);
          return value.some((v: unknown) => String(v ?? '').toLowerCase() === label);
        }
        if (typeof value === 'number') return id === value;
        return String(value ?? '').toLowerCase() === label;
      },
    }),
    ch.display({
      id: 'municipality',
      header: 'Municipio',
      size: 200,
      cell: ({ row }) =>
        row.original.municipality?.municipality ?? `#${row.original.municipality_id}`,
      filterFn: (row, columnId, value) => {
        if (!value) return true;
        const id = row.original.municipality_id;
        const label = String(row.getValue(columnId) ?? '').toLowerCase();

        if (Array.isArray(value) && value.length) {
          const ids = value.filter((v: unknown) => typeof v === 'number') as number[];
          if (ids.length && typeof id === 'number') return ids.includes(id);
          return value.some((v: unknown) => String(v ?? '').toLowerCase() === label);
        }
        if (typeof value === 'number') return id === value;
        return String(value ?? '').toLowerCase() === label;
      },
    }),
    ch.accessor('representative_name', {
      id: 'rep_name',
      header: 'Representante',
      size: 220,
      cell: (info) => info.getValue(),
    }),
    ch.accessor('representative_phone', {
      id: 'rep_phone',
      header: 'Teléfono',
      size: 140,
      cell: (info) => info.getValue(),
    }),
    ch.display({
      id: 'status',
      header: 'Estado',
      size: 140,
      cell: ({ row }) => <StatusCell value={row.original.status as any} />,  
      filterFn: (row, _columnId, value) => {
        if (!value) return true;
        const isActive = !!row.original.status;
        return value === 'active'
          ? isActive
          : value === 'inactive'
          ? !isActive
          : true;
      },
    }),
  ];

  cols.push(
    ch.display({
      id: 'actions',
      header: 'Acciones',
      size: 140,
      cell: ({ row, table }) => <ActionsCell row={row} meta={table.options.meta} />,
    })
  );

  return cols;
}
