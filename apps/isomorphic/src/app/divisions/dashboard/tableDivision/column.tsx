'use client';

import { createColumnHelper, type ColumnDef } from '@tanstack/react-table';
import TableRowActionGroup from '@core/components/table-utils/table-row-action-group';
import type { Division } from '@/services/divisionService';

const ch = createColumnHelper<Division>();

const asStatusFlag = (s: unknown) => (s === 1 || s === true ? '1' : '0');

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

export function getBasicDivisionColumns(userRoleName?: string): ColumnDef<Division, any>[] {
  return [
    ch.accessor('division_name', { id: 'name', header: 'División', size: 320 }),
    ch.accessor('division_description', {
      id: 'description',
      header: 'Descripción',
      size: 420,
      cell: ({ getValue }) => getValue() || '—',
    }),
    ch.accessor((row) => asStatusFlag(row.status), {
      id: 'status',
      header: 'Estado',
      size: 140,
      cell: ({ row }) => <StatusCell value={row.original.status as any} />,
    }),
    ch.display({
      id: 'actions',
      size: 180,
      header: 'Acciones',
      cell: ({
        row,
        table: {
          options: { meta },
        },
      }) => {
        const forbiddenActionRoles = ['Encargado de bodega', 'Auxiliar de bodega'];
        const userRole = (meta as any)?.userRole;
        const showActions = userRole ? !forbiddenActionRoles.includes(userRole) : false;

        if (!showActions) return null;

        const isInactive = asStatusFlag(row.original.status) === '0';

        return (
          <TableRowActionGroup
            onEdit={() => meta?.handleEditRow?.(row.original)}
            onActivate={
              isInactive ? () => (meta as any)?.handleActivateRow?.(row.original) : undefined
            }
            onDelete={
              !isInactive ? () => meta?.handleDeleteRow?.(row.original) : undefined
            }
            deletePopoverTitle="Desactivar división"
            deletePopoverDescription={`¿Seguro que quieres desactivar la división "${row.original.division_name}"?`}
          />
        );
      },
    }),
  ];
}
