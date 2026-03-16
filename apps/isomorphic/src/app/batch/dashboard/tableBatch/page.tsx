'use client';

import { useCallback, useEffect, useState, useTransition } from 'react';
import { useTanStackTable } from '@core/components/table/custom/use-TanStack-Table';
import Table from '@core/components/table';
import TableFooter from '@core/components/table/footer';
import TablePagination from '@core/components/table/pagination';

import batchColumns from './column';
import BatchFilters from './filters';
import { BatchService, type Batch } from '@/services/batchService';

function SemaforoLegendFancy() {
  const items = [
    {
      key: 'rojo',
      title: 'Vence en menos de 6 meses',
      circle: 'bg-rose-600 ring-rose-600/30',
    },
    {
      key: 'amarillo',
      title: 'Vence entre 6 y 12 meses',
      circle: 'bg-amber-400 ring-amber-400/30',
    },
    {
      key: 'verde',
      title: 'Vence en más de 12 meses',
      circle: 'bg-emerald-600 ring-emerald-600/30',
    },
  ] as const;

  return (
    <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
      {items.map((it) => (
        <div
          key={it.key}
          className="rounded-lg border border-gray-200 bg-white p-5 text-center shadow-sm hover:shadow-md transition-all"
        >
          <div className="mb-3 grid place-items-center">
            <span
              className={`aspect-square w-16 sm:w-20 md:w-24 rounded-full ${it.circle} ring-4 ring-offset-2 shadow-[inset_0_3px_8px_rgba(0,0,0,0.3)]`}
            />
          </div>
          <p className="text-sm font-semibold text-gray-800">{it.title}</p>
        </div>
      ))}
    </div>
  );
}

export default function BatchesPage() {
  const { table, setData: setTableData } = useTanStackTable<Batch>({
    tableData: [],
    columnConfig: batchColumns(),
    options: {
      initialState: {
        pagination: { pageIndex: 0, pageSize: 10 },
        columnVisibility: {
          status: false,
          branch_id: false,
          supply_id: false,
        },
      },
      enableColumnResizing: false,
    },
  });

  const [err, setErr] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [fullData, setFullData] = useState<Batch[]>([]);
  const [activeFilters, setActiveFilters] = useState<{
    active?: boolean;
    branch_id?: number;
    supply_id?: number;
    batch_code?: string;
    expiration_start_date?: string;
    expiration_end_date?: string;
    start_date?: string;
    end_date?: string;
  }>({});

  const normalizeDate = useCallback((input?: string | null) => {
    if (!input) return null;
    const raw = String(input).trim();
    if (!raw) return null;
    const direct = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (direct) return `${direct[1]}-${direct[2]}-${direct[3]}`;
    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime())) {
      const y = parsed.getFullYear();
      const m = String(parsed.getMonth() + 1).padStart(2, '0');
      const d = String(parsed.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }
    return null;
  }, []);

  const loadData = useCallback(() => {
    startTransition(async () => {
      try {
        setErr(null);
        const list = await BatchService.getAll();
        setFullData(list);
      } catch (e: any) {
        setErr(e?.message || 'Error cargando lotes');
        setFullData([]);
      }
    });
  }, []);

  const applyFilters = useCallback((data: Batch[], filters: typeof activeFilters) => {
    return data.filter((row) => {
      const statusVal = filters.active;
      if (typeof statusVal === 'boolean') {
        const isActive = row.status === 1 || row.status === true;
        if (isActive !== statusVal) return false;
      }

      if (filters.branch_id !== undefined && filters.branch_id !== null) {
        const branchId = row.entry?.branch_id ?? null;
        if (branchId === null || Number(branchId) !== Number(filters.branch_id)) return false;
      }

      if (filters.supply_id !== undefined && filters.supply_id !== null) {
        const supplyId = row.stock?.supply_id ?? null;
        if (supplyId === null || Number(supplyId) !== Number(filters.supply_id)) return false;
      }

      if (filters.batch_code) {
        const batchCode = String(row.batch_code ?? '').trim().toLowerCase();
        if (!batchCode.includes(filters.batch_code.trim().toLowerCase())) {
          return false;
        }
      }

      const rowExp = normalizeDate(row.expiration_date ?? null);
      if (filters.expiration_start_date) {
        const start = normalizeDate(filters.expiration_start_date);
        if (!rowExp || (start && rowExp < start)) return false;
      }
      if (filters.expiration_end_date) {
        const end = normalizeDate(filters.expiration_end_date);
        if (!rowExp || (end && rowExp > end)) return false;
      }

      const rowEntry = normalizeDate(row.entry?.entry_date ?? null);
      if (filters.start_date) {
        const start = normalizeDate(filters.start_date);
        if (!rowEntry || (start && rowEntry < start)) return false;
      }
      if (filters.end_date) {
        const end = normalizeDate(filters.end_date);
        if (!rowEntry || (end && rowEntry > end)) return false;
      }

      return true;
    });
  }, [normalizeDate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const list = applyFilters(fullData, activeFilters);
    setTableData(list);
  }, [fullData, activeFilters, applyFilters, setTableData]);

  const handleApplyFilters = useCallback((filters: typeof activeFilters) => {
    setActiveFilters({ ...filters });
  }, []);

  return (
    <section className="relative p-6">

      <h1 className="mb-2 text-3xl font-bold text-gray-900">Gestión de Lotes</h1>

      <SemaforoLegendFancy />

  <BatchFilters table={table as any} onApplyFilters={handleApplyFilters} />

      {isPending && (
        <div className="pointer-events-none absolute inset-x-6 top-[6.5rem] z-10 h-[calc(100%-8rem)] rounded-md bg-white/40 backdrop-blur-[1px]" />
      )}

      {err && <div className="mb-2 text-red-600">Error: {err}</div>}
      <Table
        table={table}
        variant="modern"
        classNames={{
          container: 'border border-muted rounded-md relative',
          rowClassName: 'last:border-0',
        }}
      />
      <TableFooter table={table} />
      <TablePagination table={table} className="py-4" />
    </section>
  );
}
