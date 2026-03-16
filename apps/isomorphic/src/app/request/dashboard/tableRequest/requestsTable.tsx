'use client';

import { useCallback, useEffect, useState, useTransition } from 'react';
import { Button } from 'rizzui';
import { useTanStackTable } from '@core/components/table/custom/use-TanStack-Table';
import Table from '@core/components/table';
import TableFooter from '@core/components/table/footer';
import TablePagination from '@core/components/table/pagination';

import requestColumns from './column';
import RequestFilters from './filters';
import { RequestService, type RequestItem, type RequestStatus } from '@/services/requestService';
import type { FiltersUI, RequestFixedFilters, RequestViewId } from './viewsConfig';
import { generateRequestsPdf } from '@/pdf/generatePdf/requestReport';

type Filters = {
  status?: RequestStatus;
  branch_sender_id?: number;
  branch_receiver_id?: number;
  startDate?: string;
  endDate?: string;
  bodega_central?: boolean | 'true';
  dateField?: 'issue' | 'receipt' | 'delivery';
};

type Props = {
  title: string;
  fixedFilters?: RequestFixedFilters;
  showFilters?: boolean;
  filtersUI: FiltersUI;
  viewId: RequestViewId;
  onFatalViewError?: (viewId: RequestViewId) => void;
  currentUserBranchId: number;
};

export default function RequestsTable({
  title,
  fixedFilters,
  showFilters = true,
  filtersUI,
  viewId,
  onFatalViewError,
  currentUserBranchId,
}: Props) {
  const { table, setData: setTableData } = useTanStackTable<RequestItem>({
    tableData: [],
    columnConfig: requestColumns(viewId),
    options: {
      initialState: {
        pagination: { pageIndex: 0, pageSize: 10 },
        columnVisibility: {
          status: false,
          branch_sender_id: false,
          branch_receiver_id: false,
        },
      },
      enableColumnResizing: false,
    },
  });

  const [err, setErr] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [lastFilters, setLastFilters] = useState<Filters | undefined>(undefined);

  const applyFixed = useCallback(
    (u?: Filters): Filters => {
      const out: Filters = { ...(u || {}) };

      if (fixedFilters?.status !== undefined) out.status = fixedFilters.status as RequestStatus;
      if (fixedFilters?.startDate !== undefined) out.startDate = fixedFilters.startDate;
      if (fixedFilters?.endDate !== undefined) out.endDate = fixedFilters.endDate;
      if (fixedFilters?.branch_sender_id !== undefined)
        out.branch_sender_id = fixedFilters.branch_sender_id;
      if (fixedFilters?.branch_receiver_id !== undefined)
        out.branch_receiver_id = fixedFilters.branch_receiver_id;

      if (fixedFilters?.receivedFromCentral) {
        out.bodega_central = 'true';
        delete out.branch_sender_id;
        delete out.branch_receiver_id;
      } else {
        delete out.bodega_central;
      }

      const hasRange = !!out.startDate || !!out.endDate;
      out.dateField = hasRange ? (out.dateField ?? 'issue') : undefined;

      return out;
    },
    [fixedFilters]
  );

  const fetchData = useCallback(
    (user?: {
      status?: string;
      branch_sender_id?: number;
      branch_receiver_id?: number;
      startDate?: string;
      endDate?: string;
      bodega_central?: boolean;
      dateField?: 'issue' | 'receipt' | 'delivery';
    }) => {
      startTransition(async () => {
        try {
          setErr(null);

          const normalized: Filters = {
            ...user,
            status: user?.status as RequestStatus | undefined,
            dateField: user?.dateField,
          };

          const merged = applyFixed(normalized);
          setLastFilters(merged);

          const list = await RequestService.list(merged);
          setTableData(list);
        } catch (e: any) {
          const message = e?.message || 'Error cargando solicitudes';
          setErr(message);

          const code =
            Number(String(e?.status || e?.response?.status || '').replace(/\D+/g, '')) || 0;
          if (
            viewId === 'enviadas' &&
            onFatalViewError &&
            (code >= 400 || /invalid|undefined/i.test(message))
          ) {
            onFatalViewError('enviadas');
          }
        }
      });
    },
    [applyFixed, setTableData, viewId, onFatalViewError]
  );

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleExportPdf = useCallback(async () => {
    try {
      const statusLabel = lastFilters?.status ?? 'Todos';
      const dateField = (lastFilters?.dateField ?? 'issue') as 'issue' | 'receipt' | 'delivery';

      await generateRequestsPdf(table as any, {
        leftLogo: '/ddriss/MSPAS2.png',
        statusLabel,
        dateField,
        startDate: lastFilters?.startDate,
        endDate: lastFilters?.endDate,
      });
    } catch (e) {
      // no-op
    }
  }, [lastFilters, table]);

  const hasRows = (table.getRowCount?.() ?? 0) > 0;

  return (
    <section className="relative p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">{title}</h2>
        <Button
          size="sm"
          className="h-9"
          variant="outline"
          disabled={!hasRows || isPending}
          onClick={handleExportPdf}
        >
          Exportar PDF
        </Button>
      </div>

      {showFilters && (
        <RequestFilters
          table={table as any}
          onApplyFilters={fetchData}
          filtersUI={filtersUI}
          currentUserBranchId={currentUserBranchId}
        />
      )}

      {isPending && (
        <div className="pointer-events-none absolute inset-x-6 top-[7rem] z-10 h-[calc(100%-8rem)] rounded-md bg-white/40 backdrop-blur-[1px]" />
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
