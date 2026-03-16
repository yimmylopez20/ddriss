'use client';

import { useCallback, useEffect, useState, useTransition } from 'react';
import { useTanStackTable } from '@core/components/table/custom/use-TanStack-Table';
import Table from '@core/components/table';
import TableFooter from '@core/components/table/footer';
import TablePagination from '@core/components/table/pagination';

import averageColumns from './column';
import AverageFilters from './filters';
import { StockAverageService, type AverageRow } from '@/services/stockAverageService';

export default function AverageStockPage() {
  const { table, setData: setTableData } = useTanStackTable<AverageRow>({
    tableData: [],
    columnConfig: averageColumns(),
    options: {
      initialState: {
        pagination: { pageIndex: 0, pageSize: 10 },
        columnVisibility: { branch_id: false, supply_id: false, level_code: false },
      },
      enableColumnResizing: false,
      meta: { lowThreshold: 20, stockCap: 100 },
    },
  });

  const [err, setErr] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [fullData, setFullData] = useState<AverageRow[]>([]);
  const [activeFilters, setActiveFilters] = useState<{ branch_id?: number; supply_id?: number }>({});

  const applyCapFromList = useCallback((list: AverageRow[]) => {
    const maxQty = Math.max(0, ...list.map((x) => Number(x.existence ?? 0)));
    table.setOptions((prev) => ({
      ...prev,
      meta: { ...(prev.meta ?? {}), stockCap: Math.max(1, maxQty || 100) },
    }));
  }, [table]);

  const loadData = useCallback(() => {
    startTransition(async () => {
      try {
        setErr(null);
        const list = await StockAverageService.getReport();
        setFullData(list);
      } catch (e: any) {
        setErr(e?.message || 'Error cargando reporte');
        setFullData([]);
      }
    });
  }, []);

  const filteredData = useCallback(
    (data: AverageRow[], filters: { branch_id?: number; supply_id?: number }) => {
      const rawBranchFilter = filters.branch_id == null ? null : Number(filters.branch_id);
      const rawSupplyFilter = filters.supply_id == null ? null : Number(filters.supply_id);

      const branchFilter = rawBranchFilter !== null && !Number.isFinite(rawBranchFilter)
        ? null
        : rawBranchFilter;
      const supplyFilter = rawSupplyFilter !== null && !Number.isFinite(rawSupplyFilter)
        ? null
        : rawSupplyFilter;

      return data.filter((row) => {
        const supplyId = row.supply_id == null ? null : Number(row.supply_id);
        const branchId = row.branch_id == null ? null : Number(row.branch_id);

        const branchMatches =
          branchFilter === null ||
          (branchId !== null && Number.isFinite(branchId) && branchId === branchFilter);

        if (!branchMatches) {
          return false;
        }

        const supplyMatches =
          supplyFilter === null ||
          (supplyId !== null && Number.isFinite(supplyId) && supplyId === supplyFilter);

        if (!supplyMatches) {
          return false;
        }

        return true;
      });
    },
    []
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const list = filteredData(fullData, activeFilters);
    setTableData(list);
    applyCapFromList(list);
  }, [fullData, activeFilters, filteredData, setTableData, applyCapFromList]);

  const handleApplyFilters = useCallback((filters: { branch_id?: number; supply_id?: number }) => {
    setActiveFilters(filters);
  }, []);

  return (
    <section className="relative p-6">
      <h1 className="mb-6 text-2xl font-semibold">Gestión de Inventario</h1>
      <AverageFilters table={table as any} onApplyFilters={handleApplyFilters} />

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
