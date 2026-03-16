'use client';

import { createColumnHelper, type ColumnDef } from '@tanstack/react-table';
import type { Batch } from '@/services/batchService';

const ch = createColumnHelper<Batch>();

function pad(n: number) { return String(n).padStart(2, '0'); }

function fmtDate(input?: string | null) {
  if (!input) return '-';
  const s = String(input).trim();

  const dOnly = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (dOnly) {
    const [, y, m, d] = dOnly;
    return `${d}/${m}/${y}`;
  }

  const dSpace = s.match(/^(\d{4}-\d{2}-\d{2})[ T]\d{2}:\d{2}:\d{2}/);
  if (dSpace && !/[zZ]|[+-]\d{2}:\d{2}$/.test(s)) {
    const [y, m, d] = dSpace[1].split('-');
    return `${d}/${m}/${y}`;
  }

  const d = new Date(s);
  if (!isNaN(d.getTime())) {
    const y = d.getUTCFullYear();
    const m = pad(d.getUTCMonth() + 1);
    const day = pad(d.getUTCDate());
    return `${day}/${m}/${y}`;
  }
  return s;
}

const lightBg: Record<'rojo' | 'amarillo' | 'verde', string> = {
  rojo: 'bg-rose-600 ring-rose-600/30',
  amarillo: 'bg-amber-400 ring-amber-400/30',
  verde: 'bg-emerald-600 ring-emerald-600/30',
};

export default function batchColumns(): ColumnDef<Batch, any>[] {
  return [
    ch.accessor((row) => row.batch_code, {
      id: 'batch_code',
      header: 'CÓDIGO DE LOTE',
      size: 200,
      cell: (info) => <span className="font-medium">{info.getValue() || '-'}</span>,
    }),

    ch.display({
      id: 'supply_info',
      header: 'INSUMO',
      size: 320,
      cell: ({ row }) => {
        const s = row.original.stock?.supply;
        return (
          <div className="flex min-w-0 flex-col">
            <span className="truncate font-medium">{s?.supply_name ?? '-'}</span>
            {s?.supply_code ? (
              <span className="truncate text-xs text-gray-500">Código: {s.supply_code}</span>
            ) : null}
          </div>
        );
      },
    }),

    ch.accessor((row) => row.stock?.unit_quantity ?? null, {
      id: 'unit_quantity',
      header: 'CANTIDAD',
      size: 120,
      cell: (info) => <span>{info.getValue() ?? '-'}</span>,
    }),

    ch.accessor((row) => row.expiration_date ?? null, {
      id: 'expiration_date',
      header: 'VENCE',
      size: 140,
      cell: (info) => <span className="whitespace-nowrap">{fmtDate(info.getValue())}</span>,
    }),

    ch.display({
      id: 'entry_info',
      header: 'ENTRADA',
      size: 220,
      cell: ({ row }) => {
        const e = row.original.entry;
        return (
          <div className="flex min-w-0 flex-col">
            <span className="text-xs text-gray-500">Fecha: {fmtDate(e?.entry_date ?? null)}</span>
            {e?.reference_document ? (
              <span className="truncate text-xs text-gray-500">Ref: {e.reference_document}</span>
            ) : null}
          </div>
        );
      },
    }),

    ch.accessor((row) => row.statusLight ?? null, {
      id: 'statusLight',
      header: 'SEMAFORO',
      size: 80,
      enableSorting: false,
      cell: ({ getValue }) => {
        const v = getValue() as 'rojo' | 'amarillo' | 'verde' | null;
        if (!v) return null;
        return (
          <div className="grid place-items-center py-1">
            <span
              className={`aspect-square w-6 sm:w-7 md:w-8 rounded-full ${lightBg[v]} ring-2 ring-offset-1 shadow-[inset_0_1px_3px_rgba(0,0,0,0.2)]`}
              title={v}
              aria-label={v}
            />
          </div>
        );
      },
      filterFn: (row, columnId, value) => {
        if (!value) return true;
        return String(row.getValue(columnId)) === String(value);
      },
    }),

    ch.display({
      id: 'status_badge',
      header: 'ESTADO',
      size: 150,
      cell: ({ row }) => {
        const active = row.original.status === 1 || row.original.status === true;
        return (
          <span className={`inline-flex items-center gap-2 text-sm font-medium ${active ? 'text-green-700' : 'text-rose-700'}`}>
            <span className={`inline-block size-2.5 rounded-full ${active ? 'bg-green-600' : 'bg-rose-600'}`} />
            {active ? 'Activo' : 'Inactivo'}
          </span>
        );
      },
    }),

    ch.accessor((row) => (row.status === 1 || row.status === true ? '1' : '0'), {
      id: 'status', header: 'status', enableSorting: false, size: 1, filterFn: () => true,
    }),
    ch.accessor((row) => row.entry?.branch_id ?? null, {
      id: 'branch_id', header: 'branch_id', enableSorting: false, size: 1, filterFn: () => true,
    }),
    ch.accessor((row) => row.stock?.supply_id ?? null, {
      id: 'supply_id', header: 'supply_id', enableSorting: false, size: 1, filterFn: () => true,
    }),
  ];
}
