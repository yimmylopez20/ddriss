'use client';

import { createColumnHelper, type ColumnDef } from '@tanstack/react-table';
import type { DemandAverage } from '@/services/demandAverageService';
import { PiTrashDuotone } from 'react-icons/pi';
import DeletePopover from '@core/components/delete-popover';

const ch = createColumnHelper<DemandAverage>();

const asStatusFlag = (s: unknown) => (s === 1 || s === true ? '1' : '0');
export const equalsFilter = (row: any, columnId: string, value: unknown) =>
  String(row.getValue(columnId)) === String(value ?? '');

const MONTH_FORMATTER = new Intl.DateTimeFormat('es-ES', {
  month: 'long',
  year: 'numeric',
});

function formatMonthLabel(raw?: string | null): string {
  if (!raw) return '—';
  const input = raw.trim();
  if (!input) return '—';

  const plainDate = /^\d{4}-\d{2}-\d{2}$/.test(input)
    ? new Date(`${input}T00:00:00`)
    : new Date(input);

  if (Number.isNaN(plainDate.getTime())) return '—';

  const label = MONTH_FORMATTER.format(plainDate);
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function StatusCell({ value }: { value: boolean | number }) {
  const active = value === 1 || value === true;
  return (
    <span className="inline-flex items-center gap-2 text-sm font-medium">
      <span
        className={`inline-block size-2.5 rounded-full ${
          active ? 'bg-green-600' : 'bg-rose-600'
        }`}
      />
      <span className={active ? 'text-green-700' : 'text-rose-700'}>
        {active ? 'Activo' : 'Inactivo'}
      </span>
    </span>
  );
}

export const demandAverageColumns: ColumnDef<DemandAverage, any>[] = [
  // ID visible
  ch.accessor('average_id', {
    id: 'average_id',
    header: 'ID',
    size: 80,
    cell: ({ getValue }) => <span>#{getValue() as number}</span>,
  }),

  // Insumo
  ch.accessor((row) => row.supply?.supply_name || '—', {
    id: 'supply',
    header: 'Insumo',
    size: 280,
    enableSorting: true,
    cell: ({ row }) => (
      <div className="flex flex-col min-w-0">
        <span className="font-medium truncate">{row.original.supply?.supply_name || '—'}</span>
        {row.original.supply?.supply_code ? (
          <span className="text-xs text-gray-600 truncate">{row.original.supply?.supply_code}</span>
        ) : null}
      </div>
    ),
  }),

  ch.accessor((row) => row.branch?.branch_name || '—', {
    id: 'branch',
    header: 'Sede',
    size: 240,
    enableSorting: true,
  }),

  ch.accessor((row) => Number(row.average), {
    id: 'average',
    header: 'Promedio',
    size: 140,
    enableSorting: true,
    cell: ({ getValue }) => {
      const n = Number(getValue());
      return Number.isFinite(n) ? Math.round(n) : '—';
    },
  }),

  ch.accessor((row) => row.month ?? null, {
    id: 'month',
    header: 'Periodo',
    size: 180,
    enableSorting: false,
    cell: ({ row }) => {
      const label = formatMonthLabel(row.original.month as string | null | undefined);
      return <span className="capitalize">{label}</span>;
    },
  }),

  ch.accessor((row) => asStatusFlag(row.estado), {
    id: 'status',
    header: 'Estado',
    size: 140,
    cell: ({ row }) => <StatusCell value={row.original.estado as any} />,
    filterFn: equalsFilter,
  }),

  ch.accessor((row) => row.branch_id ?? null, {
    id: 'branch_id',
    header: 'branch_id',
    enableSorting: false,
    size: 1,
    cell: () => null,
    filterFn: equalsFilter,
  }),

  ch.accessor((row) => row.branch?.branch_type_id ?? null, {
    id: 'branch_type_id',
    header: 'branch_type_id',
    enableSorting: false,
    size: 1,
    cell: () => null,
    filterFn: equalsFilter,
  }),

  ch.accessor((row) => row.supply_id ?? null, {
    id: 'supply_id',
    header: 'supply_id',
    enableSorting: false,
    size: 1,
    cell: () => null,
    filterFn: equalsFilter,
  }),

  ch.display({
    id: 'actions',
    header: 'Acciones',
    size: 120,
    cell: ({
      row,
      table: {
        options: { meta },
      },
    }) => {
      const isInactive =
        row.original.estado === 0 ||
        row.original.estado === false ||
        String(row.original.estado) === '0';

      // Only allow deactivation. If the row is inactive, render nothing.
      if (isInactive) return null;

      return (
        <div className="flex items-center gap-2">
          <DeletePopover
            title="Desactivar promedio"
            description={`¿Seguro que quieres desactivar el promedio de demanda para "${
              row.original.supply?.supply_name || 'este insumo'
            }"?`}
            onDelete={() => (meta as any)?.handleDeleteRow?.(row.original)}
          />
        </div>
      );
    },
  }),
];
