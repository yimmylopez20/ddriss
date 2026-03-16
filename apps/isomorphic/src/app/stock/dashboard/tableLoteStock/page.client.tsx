'use client';

import { useCallback, useEffect, useState, useTransition } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button, Badge } from 'rizzui';
import { useTanStackTable } from '@core/components/table/custom/use-TanStack-Table';
import Table from '@core/components/table';
import TableFooter from '@core/components/table/footer';
import TablePagination from '@core/components/table/pagination';

import batchColumns from './column';
import BatchFilters from './filters';
import { BatchService, type Batch } from '@/services/batchService';
import { StockAverageService } from '@/services/stockAverageService';

export default function LoteStockPageClient() {
  const router = useRouter();
  const params = useSearchParams();
  const supplyId = Number(params.get('supply_id'));
  const branchId = Number(params.get('branch_id'));

  const { table, setData: setTableData } = useTanStackTable<Batch>({
    tableData: [],
    columnConfig: batchColumns(),
    options: {
      initialState: {
        pagination: { pageIndex: 0, pageSize: 10 },
        columnVisibility: { status: false, branch_id: false, supply_id: false },
      },
      enableColumnResizing: false,
    },
  });

  const [err, setErr] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [supplyInfo, setSupplyInfo] = useState<{ name: string; code: string; existence: number } | null>(null);

  const fetchData = useCallback(
    (filters?: { active?: boolean }) => {
      startTransition(async () => {
        try {
          setErr(null);
          const list = await BatchService.getAllFiltered({
            ...filters,
            branch_id: branchId,
            supply_id: supplyId,
          });
          setTableData(list);

          const stockList = await StockAverageService.getReportFiltered({
            supply_id: supplyId,
            branch_id: branchId,
          });
          const current = stockList[0];
          if (current) {
            setSupplyInfo({
              name: current.supply_name ?? '—',
              code: current.supply_code ?? '',
              existence: Number(current.existence ?? 0),
            });
          }
        } catch (e: any) {
          setErr(e?.message || 'Error cargando lotes');
        }
      });
    },
    [setTableData, branchId, supplyId]
  );

  useEffect(() => {
    if (supplyId && branchId) fetchData();
  }, [fetchData, supplyId, branchId]);

  return (
    <section className="relative p-6">
      <div className="mb-6 flex flex-wrap items-center justify-between rounded-lg border border-gray-200/70 bg-white p-5 shadow-sm">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold text-gray-900">{supplyInfo?.name ?? 'Insumo'}</h1>
          {supplyInfo?.code && (
            <p className="text-sm text-gray-500 mt-1">Código: {supplyInfo.code}</p>
          )}
        </div>
        {supplyInfo && (
          <Badge
            color="success"
            className="rounded-lg px-4 py-2 text-sm font-medium bg-emerald-50 text-emerald-700 border border-emerald-200"
          >
            <span className="inline-flex items-center gap-2">
              <span className="inline-block size-2 rounded-full bg-emerald-600" />
              Existencia total: {supplyInfo.existence}
            </span>
          </Badge>
        )}
      </div>

      <BatchFilters table={table as any} onApplyFilters={fetchData} />

      {isPending && (
        <div className="pointer-events-none absolute inset-x-6 top-[9rem] z-10 h-[calc(100%-8rem)] rounded-md bg-white/40 backdrop-blur-[1px]" />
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

      <div className="flex justify-end mt-6">
        <Button
          size="md"
          className="bg-blue-600 text-white font-medium hover:bg-blue-700 transition-colors rounded-lg shadow-sm"
          onClick={() => router.push('/stock/dashboard/tableStock')}
        >
          ← Regresar al Inventario
        </Button>
      </div>
    </section>
  );
}
