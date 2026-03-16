"use client";

import { createColumnHelper, type ColumnDef } from '@tanstack/react-table';
import TableRowActionGroup from '@core/components/table-utils/table-row-action-group';
import type { Supply } from '@/services/supplyService';
import { formatPrice } from '@core/hooks/use-price';

const ch = createColumnHelper<Supply>();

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

export function getBasicSupplyColumns(userRoleName?: string): ColumnDef<Supply, any>[] {
  const allowedRoles = ['Administrador', 'Encargado de bodega central', 'Encargado de logistica'];
  const showPrice = userRoleName ? allowedRoles.includes(userRoleName) : false;

  const cols: ColumnDef<Supply, any>[] = [
    ch.accessor('supply_code', { id: 'code', header: 'Código', size: 140 }),
    ch.accessor('supply_name', { id: 'name', header: 'Nombre', size: 240 }),
    ch.accessor('supply_description', { id: 'description', header: 'Descripción', size: 320 }),
  ];

  if (showPrice) {
    cols.push(
      ch.accessor('unit_price', {
        id: 'price',
        header: 'Precio',
        size: 140,
        cell: ({ getValue }) => {
          const raw = getValue();
          const num = typeof raw === 'number' ? raw : Number(raw ?? 0);
          if (!Number.isFinite(num)) return '—';
          // Use GTQ (Quetzales) and es-GT locale for formatting
          return <span>{formatPrice({ amount: num, currencyCode: 'GTQ', locale: 'es-GT', fractions: 2 })}</span>;
        },
      })
    );
  }

  cols.push(
    ch.accessor((row) => String(row.division_id ?? ''), {
      id: 'division',
      header: 'División',
      size: 220,
      cell: ({ row }) => row.original.division?.division_name ?? '—',
    })
  );
  cols.push(
    ch.accessor((row) => asStatusFlag(row.status), {
      id: 'status',
      header: 'Estado',
      size: 140,
      cell: ({ row }) => <StatusCell value={row.original.status as any} />,
    })
  );

  cols.push(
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
            deletePopoverTitle="Desactivar insumo"
            deletePopoverDescription={`¿Seguro que quieres desactivar el insumo "${row.original.supply_name}"?`}
          />
        );
      },
    })
  );

  return cols;
}
