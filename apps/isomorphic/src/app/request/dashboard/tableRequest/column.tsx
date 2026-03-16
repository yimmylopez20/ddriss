'use client';

import { createColumnHelper, type ColumnDef } from '@tanstack/react-table';
import type { RequestItem } from '@/services/requestService';
import type { RequestViewId } from './viewsConfig';
import Link from 'next/link';

const ch = createColumnHelper<RequestItem>();

function pad(n: number) { return String(n).padStart(2, '0'); }
function fmtDate(s?: string | null) {
  if (!s) return '-';
  const dOnly = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (dOnly) return `${dOnly[3]}/${dOnly[2]}/${dOnly[1]}`;
  const d = new Date(s);
  if (!isNaN(d.getTime())) {
    const y = d.getUTCFullYear(), m = pad(d.getUTCMonth() + 1), day = pad(d.getUTCDate());
    return `${day}/${m}/${y}`;
  }
  return s;
}

export default function requestColumns(originView: RequestViewId): ColumnDef<RequestItem, any>[] {
  return [
    ch.accessor('requisition_no', {
      id: 'requisition_no',
      header: 'No. REQUISICIÓN',
      size: 220,
      cell: (info) => <span className="font-medium">{info.getValue() || '-'}</span>,
    }),

    ch.accessor((row) => row.issue_date ?? null, {
      id: 'issue_date',
      header: 'EMISIÓN',
      size: 140,
      cell: (info) => <span className="whitespace-nowrap">{fmtDate(info.getValue())}</span>,
    }),

    ch.accessor((row) => row.receipt_date ?? null, {
      id: 'receipt_date',
      header: 'RECEPCIÓN',
      size: 140,
      cell: (info) => <span className="whitespace-nowrap">{fmtDate(info.getValue())}</span>,
    }),

    ch.accessor((row) => row.delivery_date ?? null, {
      id: 'delivery_date',
      header: 'ENTREGA',
      size: 140,
      cell: (info) => <span className="whitespace-nowrap">{fmtDate(info.getValue())}</span>,
    }),

    ch.display({
      id: 'sender',
      header: 'SEDE EMISORA',
      size: 260,
      cell: ({ row }) => (
        <div className="flex min-w-0 flex-col">
          <span className="truncate font-medium">{row.original.branch_sender?.branch_name ?? '-'}</span>
        </div>
      ),
    }),
    ch.display({
      id: 'receiver',
      header: 'SEDE RECEPTORA',
      size: 260,
      cell: ({ row }) => (
        <div className="flex min-w-0 flex-col">
          <span className="truncate font-medium">{row.original.branch_receiver?.branch_name ?? '-'}</span>
        </div>
      ),
    }),
    ch.accessor((row) => row.status ?? '-', {
      id: 'status_text',
      header: 'ESTADO',
      size: 180,
      cell: ({ getValue }) => {
        const val = String(getValue() || '-');
        const ok = ['Autorizada', 'Completada', 'Lista para recoger'].includes(val);
        return (
          <span className={`inline-flex items-center gap-2 text-sm font-medium ${ok ? 'text-green-700' : 'text-gray-700'}`}>
            <span className={`inline-block size-2.5 rounded-full ${ok ? 'bg-green-600' : 'bg-gray-400'}`} />
            {val}
          </span>
        );
      },
    }),
    ch.accessor((row) => row.request_details?.length ?? 0, {
      id: 'items',
      header: 'ÍTEMS',
      size: 90,
    }),

    ch.accessor((row) => row.status ?? '', { id: 'status', header: 'status', enableSorting: false, size: 1 }),
    ch.accessor((row) => row.branch_sender?.branch_id ?? null, { id: 'branch_sender_id', header: 'branch_sender_id', enableSorting: false, size: 1 }),
    ch.accessor((row) => row.branch_receiver?.branch_id ?? null, { id: 'branch_receiver_id', header: 'branch_receiver_id', enableSorting: false, size: 1 }),

    ch.display({
      id: 'acciones',
      header: 'ACCIONES',
      size: 140,
      cell: ({ row }) => (
        <Link
          href={{
            pathname: `/request/${row.original.request_id}`,
            query: { view: originView }, 
          }}
          className="text-primary hover:underline"
        >
          Ver detalle
        </Link>
      ),
    }),
  ];
}
