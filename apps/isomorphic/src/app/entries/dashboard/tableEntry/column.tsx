'use client';

import { createColumnHelper, type ColumnDef } from '@tanstack/react-table';
import type { Entry } from '@/services/entryService';
import Link from 'next/link';
import { PiEyeDuotone, PiTrashDuotone } from 'react-icons/pi';
import { Dialog, Transition } from '@headlessui/react';
import { Fragment, useEffect, useState } from 'react';

const ch = createColumnHelper<Entry>();
const asStatusFlag = (s: unknown) => (s === 1 || s === true ? '1' : '0');

function parseLocalDateOnly(iso?: string): Date | null {
  if (!iso) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const y = Number(m[1]); const mo = Number(m[2]); const d = Number(m[3]);
  return new Date(y, mo - 1, d, 0, 0, 0, 0);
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

function endOfDayLocal(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
}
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
        {active ? 'Activo' : 'Anulado'}
      </span>
    </span>
  );
}

function ConfirmAnular({
  entry,
  onConfirm,
}: {
  entry: Entry;
  onConfirm?: (e: Entry) => Promise<any> | void;
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    setErrMsg(null);
    setLoading(false);
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const handleConfirm = async () => {
    setLoading(true);
    setErrMsg(null);
    try {
      if (onConfirm) {
        const result = onConfirm(entry);
        if (result instanceof Promise) {
          await result;
        }
      }
      setOpen(false);
    } catch (e: any) {
      let backendMsg = e?.response?.data?.message || e?.message || 'No fue posible anular la entrada.';
      setErrMsg(backendMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-gray-200/70 hover:bg-rose-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
        title="Anular entrada"
      >
        <PiTrashDuotone className="h-4 w-4" />
      </button>

      <Transition show={open} as={Fragment}>
        <Dialog as="div" className="relative z-[999]" onClose={setOpen}>
          <Transition.Child
            as={Fragment}
            enter="transition-opacity ease-out duration-200"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="transition-opacity ease-in duration-150"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div className="fixed inset-0 bg-black/40" />
          </Transition.Child>

          <div className="fixed inset-0 overflow-y-auto">
            <div className="flex min-h-full items-center justify-center p-4">
              <Transition.Child
                as={Fragment}
                enter="transition ease-out duration-200 transform"
                enterFrom="opacity-0 scale-95"
                enterTo="opacity-100 scale-100"
                leave="transition ease-in duration-150 transform"
                leaveFrom="opacity-100 scale-100"
                leaveTo="opacity-0 scale-95"
              >
                <Dialog.Panel className="w-full max-w-sm rounded-xl bg-white p-5 shadow-2xl ring-1 ring-black/10">
                  <Dialog.Title className="text-base font-semibold text-gray-900">
                    Confirmar anulación
                  </Dialog.Title>

                  <div className="mt-3 text-sm text-gray-700">
                    ¿Estás seguro de anular la entrada{' '}
                    <span className="font-bold">#{entry.entry_id}</span>?
                  </div>
                  {errMsg && (
                    <div className="mt-3 rounded bg-rose-50 p-2 text-xs text-rose-700 border border-rose-200">
                      {errMsg}
                    </div>
                  )}

                  <div className="mt-5 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setOpen(false)}
                      className="rounded-md px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100"
                      disabled={loading}
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirm}
                      className="rounded-md bg-rose-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-60"
                      disabled={loading}
                    >
                      {loading ? 'Anulando…' : 'Anular'}
                    </button>
                  </div>
                </Dialog.Panel>
              </Transition.Child>
            </div>
          </div>
        </Dialog>
      </Transition>
    </>
  );
}

export const basicEntryColumns: ColumnDef<Entry, any>[] = [
  ch.accessor('entry_id', {
    id: 'entry_id',
    header: 'No. Entrada',
    size: 120,
    cell: ({ getValue }) => <span className="whitespace-nowrap">#{getValue() as number}</span>,
  }),

  ch.accessor('entry_date', {
    id: 'entry_date',
    header: 'Fecha',
    size: 140,
    cell: ({ getValue }) => <span className="whitespace-nowrap">{formatDateEs(getValue() as string)}</span>,
    filterFn: betweenDates,
  }),

  ch.accessor('reference_document', {
    id: 'reference_document',
    header: 'Documento Ref.',
    size: 260,
    cell: ({ getValue }) => getValue() || '—',
  }),

  ch.accessor((row) => row.branch?.branch_name ?? '—', {
    id: 'branch_name',
    header: 'Sede',
    size: 220,
  }),

  ch.accessor((row) => row.branch?.branch_id ?? null, {
    id: 'branch_id',
    header: 'branch_id(hidden)',
    enableHiding: true,
    enableSorting: false,
    cell: () => null,
    meta: { isColumnDraggable: false },
    filterFn: equalsFilter,
  }),

  ch.accessor((row) => {
    const direct = (row as any)?.branch?.branch_type_id;
    const nested = (row as any)?.branch?.branch_type?.branch_type_id;
    return String(direct ?? nested ?? '');
  }, {
    id: 'branch_type_id',
    header: 'branch_type_id(hidden)',
    enableHiding: true,
    enableSorting: false,
    cell: () => null,
    meta: { isColumnDraggable: false },
    filterFn: equalsFilter,
  }),
  ch.accessor((row) => String(row.total ?? '0'), {
    id: 'total',
    header: 'Total (Q)',
    size: 140,
    cell: ({ getValue }) => {
      const v = getValue(); const n = Number(v);
      return Number.isFinite(n) ? `Q ${n.toFixed(2)}` : v;
    },
  }),

  ch.accessor((row) => (row.status === 1 || row.status === true ? '1' : '0'), {
    id: 'status',
    header: 'Estado',
    size: 140,
    cell: ({ row }) => <StatusCell value={row.original.status as any} />,
    filterFn: equalsFilter,
  }),

  ch.accessor((row) => (row.entry_details?.length ?? 0), {
    id: 'items',
    header: 'Ítems',
    size: 90,
  }),

  ch.display({
    id: 'actions',
    size: 160,
    header: 'Acciones',
    cell: ({
      row,
      table: {
        options: { meta },
      },
    }) => {
      const isInactive =
        row.original.status === 0 ||
        row.original.status === false ||
        String(row.original.status) === '0';

      return (
        <div className="flex items-center gap-2">

          <Link
            href={`/entries/${row.original.entry_id}`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-gray-200/70 hover:bg-gray-50"
            title="Ver"
          >
            <PiEyeDuotone className="h-4 w-4" />
          </Link>

          {!isInactive && (
            <ConfirmAnular
              entry={row.original}
              onConfirm={(entry) => meta?.handleCancelRow?.(entry)}
            />
          )}
        </div>
      );
    },
  }),
];

export function getBasicEntryColumns(userRoleName?: string): ColumnDef<Entry, any>[] {
  const isEncargado = userRoleName === 'Encargado de bodega';
  if (!isEncargado) return basicEntryColumns;
  // Ocultar la columna de Total para Encargado de bodega
  return basicEntryColumns.filter((col: any) => col?.id !== 'total');
}