'use client';

import { createColumnHelper, type ColumnDef } from '@tanstack/react-table';
import type { MovementItem } from '@/services/movementService';
import { PiTrashDuotone } from 'react-icons/pi';
import { useState, useRef, useEffect } from 'react';

  const ch = createColumnHelper<MovementItem>();

function DeleteConfirmButton({
  disabled,
  title,
  description,
  onConfirm,
}: {
  disabled?: boolean;
  title: string;
  description: string;
  onConfirm: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handle(e: MouseEvent) {
      if (open && ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, [open]);

  return (
    <div className="relative inline-flex" ref={ref}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex h-9 w-9 items-center justify-center rounded-md border transition
          ${disabled ? 'cursor-not-allowed opacity-50' : 'hover:bg-rose-50'}
          border-gray-200/70`}
        title={title}
      >
        <PiTrashDuotone className="h-4 w-4" />
      </button>

      {open && !disabled && (
        <div
          className="absolute right-0 top-10 z-50 w-[320px] rounded-lg border border-gray-200 bg-white p-4 shadow-lg"
          role="dialog"
          aria-modal="true"
        >
          <div className="mb-2 text-[15px] font-semibold text-gray-900">{title}</div>
          <p className="mb-4 text-sm text-gray-600">{description}</p>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="h-9 rounded-md border border-gray-200 bg-white px-3 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              No, volver
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onConfirm();
              }}
              className="h-9 rounded-md bg-rose-600 px-3 text-sm font-semibold text-white hover:bg-rose-700"
            >
              Sí, cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function parseLocalDateOnly(iso?: string): Date | null {
  if (!iso) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const y = Number(m[1]); const mo = Number(m[2]); const d = Number(m[3]);
  return new Date(y, mo - 1, d, 0, 0, 0, 0);
}
function endOfDayLocal(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
}
function formatDateEs(input: string | Date | null | undefined) {
  if (!input) return '—';
  const d =
    typeof input === 'string'
      ? (/^\d{4}-\d{2}-\d{2}$/.test(input) ? parseLocalDateOnly(input) : new Date(input))
      : input;
  if (!d || isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
}
export const equalsFilter = (row: any, columnId: string, value: unknown) =>
  String(row.getValue(columnId)) === String(value ?? '');
export const betweenDates: any = (
  row: any,
  columnId: string,
  value?: { start?: string; end?: string }
) => {
  if (!value || (!value.start && !value.end)) return true;
  const raw = row.getValue(columnId);
  if (!raw) return false;

  const cellDate =
    typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw)
      ? parseLocalDateOnly(raw)
      : new Date(raw);
  if (!cellDate || isNaN(cellDate.getTime())) return false;

  if (value.start) {
    const s = parseLocalDateOnly(value.start);
    if (s && cellDate < s) return false;
  }
  if (value.end) {
    const e = parseLocalDateOnly(value.end);
    if (e && cellDate > endOfDayLocal(e)) return false;
  }
  return true;
};

function StatusCell({ value }: { value: boolean | number }) {
  const active = value === 1 || value === true;
  return (
    <span className="inline-flex items-center gap-2 text-sm font-medium">
      <span className={`inline-block size-2.5 rounded-full ${active ? 'bg-green-dark' : 'bg-rose-500'}`} />
      <span className={active ? 'text-green-dark' : 'text-rose-600'}>
        {active ? 'Activo' : 'Inactivo'}
      </span>
    </span>
  );
}

const money = (v?: number | string | null) => {
  if (v === null || v === undefined || v === '') return '—';
  const n = typeof v === 'string' ? Number(v) : v;
  if (!isFinite(Number(n))) return String(v);
  return Number(n).toLocaleString('es-GT', { style: 'currency', currency: 'GTQ', minimumFractionDigits: 2 });
};

export const movementColumns: ColumnDef<MovementItem, any>[] = [
  ch.accessor('movement_id', {
    id: 'movement_id',
    header: 'No. Mov.',
    size: 110,
    cell: ({ getValue }) => <span className="whitespace-nowrap">#{getValue() as number}</span>,
  }),

  ch.accessor('movement_date', {
    id: 'movement_date',
    header: 'Fecha',
    size: 140,
    cell: ({ getValue }) => <span className="whitespace-nowrap">{formatDateEs(getValue() as string)}</span>,
    filterFn: betweenDates,
  }),

  ch.accessor((r) => r.movement_direction, {
    id: 'direction',
    header: 'Dirección',
    size: 120,
    cell: ({ getValue }) => {
      const v = String(getValue());
      const cls = v === 'Entrada' ? 'bg-emerald-50 text-emerald-700' : 'bg-sky-50 text-sky-700';
      return (
        <span className={`inline-flex items-center gap-2 rounded-full px-2 py-0.5 text-sm ${cls}`}>
          <span className="inline-block size-2.5 rounded-full bg-current/60" />
          {v || '—'}
        </span>
      );
    },
    filterFn: equalsFilter,
  }),

  ch.accessor((row) => row.movement_type?.movement_type ?? '—', {
    id: 'movement_type_name',
    header: 'Tipo',
    size: 200,
  }),

  ch.accessor((row) => String(row.movement_type?.movement_type_id ?? ''), {
    id: 'movement_type',
    header: 'movement_type(hidden)',
    enableHiding: true,
    enableSorting: false,
    cell: () => null,
    meta: { isColumnDraggable: false },
    filterFn: equalsFilter,
  }),

  ch.accessor((row) => row.supply?.supply_name ?? '—', {
    id: 'supply_name',
    header: 'Insumo',
    size: 200,
    cell: ({ row }) => {
      const s = row.original.supply;
      if (!s) return '—';
      return (
        <div className="min-w-0">
          <div className="truncate font-medium">{s.supply_name}</div>
          <div className="text-xs text-gray-500">{s.supply_code}</div>
        </div>
      );
    },
  }),
  ch.accessor((row) => String(row.supply?.supply_id ?? ''), {
    id: 'supply',
    header: 'supply(hidden)',
    enableHiding: true,
    enableSorting: false,
    cell: () => null,
    meta: { isColumnDraggable: false },
    filterFn: equalsFilter,
  }),

  ch.accessor((row) => row.branch?.branch_name ?? '—', {
    id: 'branch_name',
    header: 'Sede',
    size: 220,
  }),
  ch.accessor((row) => row.batch?.batch_code ?? '—', {
    id: 'batch_code',
    header: 'Lote',
    size: 160,
    cell: ({ getValue }) => <span className="whitespace-nowrap">{getValue() as string || '—'}</span>,
    filterFn: equalsFilter,
  }),
  ch.accessor((row) => String(row.branch?.branch_id ?? ''), {
    id: 'branch',
    header: 'branch(hidden)',
    enableHiding: true,
    enableSorting: false,
    cell: () => null,
    meta: { isColumnDraggable: false },
    filterFn: equalsFilter,
  }),

  ch.accessor('quantity', {
    id: 'quantity',
    header: 'Cantidad',
    size: 90,
    cell: ({ getValue }) => {
      const v = getValue(); const n = Number(v);
      return Number.isFinite(n) ? Math.floor(n) : '—';
    },
  }),
  ch.accessor((r) => r.unit_price ?? null, {
    id: 'unit_price',
    header: 'Precio Unitario',
    size: 130,
    cell: ({ getValue }) => money(getValue()),
  }),
  ch.accessor((r) => r.total_price ?? null, {
    id: 'total_price',
    header: 'Total',
    size: 130,
    cell: ({ getValue }) => money(getValue()),
  }),

  ch.accessor((row) => (row.status === 1 || row.status === true ? '1' : '0'), {
    id: 'status',
    header: 'Estado',
    size: 140,
    cell: ({ row }) => <StatusCell value={row.original.status as any} />,
    filterFn: equalsFilter,
  }),
ch.accessor((row) => String(row.branch?.branch_type_id ?? ''), {
  id: 'branch_type_id',            
  header: 'branch_type_id(hidden)',
  enableHiding: true,
  enableSorting: false,
  cell: () => null,
  meta: { isColumnDraggable: false },
  filterFn: equalsFilter,
}),

ch.accessor((row: any) => String((row as any).requisition_no ?? (row as any).request?.requisition_no ?? ''), {
  id: 'requisition_no',
  header: 'requisition_no(hidden)',
  enableHiding: true,
  enableSorting: false,
  cell: () => null,
  meta: { isColumnDraggable: false },
  filterFn: equalsFilter,
}),

ch.accessor((row: any) => String((row as any).reference_document ?? (row as any).request?.reference_document ?? ''), {
  id: 'reference_document',
  header: 'reference_document(hidden)',
  enableHiding: true,
  enableSorting: false,
  cell: () => null,
  meta: { isColumnDraggable: false },
  filterFn: equalsFilter,
}),


  ch.display({
    id: 'actions',
    header: 'Acciones',
    size: 140,
    cell: ({
      row,
      table: {
        options: { meta },
      },
    }) => {
      const inactive =
        row.original.status === 0 ||
        row.original.status === false ||
        String(row.original.status) === '0';

      if (inactive) {
        return null;
      }

      // Only allow cancel/deactivate when both request_detail_id and entry_detail_id are null
      const hasRequestDetail = (row.original as any).request_detail_id !== null && typeof (row.original as any).request_detail_id !== 'undefined';
      const hasEntryDetail = (row.original as any).entry_detail_id !== null && typeof (row.original as any).entry_detail_id !== 'undefined';
      const canCancel = !hasRequestDetail && !hasEntryDetail;

      const disabled = !canCancel;
      const disabledTitle = disabled
        ? 'No se puede cancelar: movimiento asociado a una entrada o solicitud.'
        : 'Cancelar movimiento';

      return (
        <DeleteConfirmButton
          disabled={disabled}
          title={disabled ? disabledTitle : 'Cancelar movimiento'}
          description={`¿Seguro que quieres cancelar el movimiento #${row.original.movement_id} (${row.original.movement_direction} - ${row.original.supply?.supply_name ?? '—'})?`}
          onConfirm={() => meta?.handleCancelRow?.(row.original)}
        >
          {/* fallback title on button for disabled state */}
        </DeleteConfirmButton>
      );
    },
  }),
];
