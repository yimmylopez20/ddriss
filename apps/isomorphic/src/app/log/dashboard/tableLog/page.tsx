'use client';

import { useCallback, useEffect, useState } from 'react';
import { PiSpinnerBold } from 'react-icons/pi';
import { useTanStackTable } from '@core/components/table/custom/use-TanStack-Table';
import Table from '@core/components/table';
import TableFooter from '@core/components/table/footer';
import TablePagination from '@core/components/table/pagination';

import logColumns from './column';
import LogsFilters from './filters';
import { LogService, type LogItem } from '@/services/logService';

export default function LogsPage() {
  const [data, setData] = useState<LogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  const { table, setData: setTableData } = useTanStackTable<LogItem>({
    tableData: [],
    columnConfig: logColumns(),
    options: {
      initialState: { pagination: { pageIndex: 0, pageSize: 10 } },
    },
  });

  const fetchData = useCallback(
    async (filters?: { username?: string; branch_name?: string }) => {
      try {
        setLoading(true);
        setErr(null);
        const list = filters
          ? await LogService.getAllFiltered(filters)
          : await LogService.getAll();
        setData(list);
        setTableData(list);
      } catch (e: any) {
        setErr(e?.message || 'Error cargando logs');
      } finally {
        setLoading(false);
      }
    },
    [setTableData]
  );

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return (
    <div className="mt-14 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Bitácora del sistema</h1>
        </div>

        {/* Loader y/o error compacto */}
        <div className="min-h-[24px] flex items-center">
          {loading ? (
            <span className="inline-flex items-center gap-2 text-sm text-gray-500">
              <PiSpinnerBold className="h-4 w-4 animate-spin" />
              Cargando…
            </span>
          ) : err ? (
            <span className="text-sm text-rose-600">{err}</span>
          ) : null}
        </div>
      </div>

      <LogsFilters
        table={table}
        onApplyFilters={(f) => fetchData(f)}
      />

      <div className={loading ? 'pointer-events-none opacity-60 transition-opacity' : ''}>
        <Table
          table={table}
          variant="modern"
          classNames={{
            container: 'border border-muted rounded-md',
            rowClassName: 'last:border-0',
          }}
        />
        <TableFooter table={table} />
        <TablePagination table={table} className="py-4" />
      </div>
    </div>
  );
}
