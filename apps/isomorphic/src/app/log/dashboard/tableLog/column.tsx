'use client';

import { createColumnHelper, type ColumnDef } from '@tanstack/react-table';
import type { LogItem } from '@/services/logService';

const ch = createColumnHelper<LogItem>();

function fmtDate(iso?: string) {
  if (!iso) return '';
  try { return new Date(iso).toLocaleString(); } catch { return iso; }
}

export default function logColumn(): ColumnDef<LogItem, any>[] {
  return [
    ch.accessor('log_datetime', {
      id: 'log_datetime',
      header: 'FECHA/HORA',
      size: 220,
      cell: (info) => <span className="whitespace-nowrap">{fmtDate(info.getValue())}</span>,
    }),

    ch.display({
      id: 'username',
      header: 'USUARIO',
      size: 240,
      cell: ({ row }) => {
        const u = row.original.user;
        const full = [u?.names, u?.last_names].filter(Boolean).join(' ');
        return (
          <div className="flex flex-col">
            <span className="font-medium">{u?.username ?? '-'}</span>
            {full ? <span className="text-xs text-gray-500">{full}</span> : null}
          </div>
        );
      },
      filterFn: (row, _id, v) => {
        if (!v) return true;
        return String(row.original.user?.username ?? '').toLowerCase() === String(v).toLowerCase();
      },
    }),

    ch.display({
      id: 'branch_name',
      header: 'SEDE',
      size: 260,
      cell: ({ row }) => row.original.user?.branch?.branch_name ?? '-',
      filterFn: (row, _id, v) => {
        if (!v) return true;
        return String(row.original.user?.branch?.branch_name ?? '').toLowerCase() === String(v).toLowerCase();
      },
    }),

    ch.display({
      id: 'action',
      header: 'ACCIÓN',
      size: 220,
      cell: ({ row }) => (row.original as any).action ?? (row.original as any).log_action ?? '-',
    }),

    ch.display({
      id: 'detail',
      header: 'DETALLE',
      size: 420,
      cell: ({ row }) => (row.original as any).detail ?? (row.original as any).log_description ?? '-',
    }),
  ];
}
