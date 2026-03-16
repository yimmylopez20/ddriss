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
import { generateAdminRequestsPdf } from '@/pdf/generatePdf/requestAdminReport';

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
  viewId: RequestViewId; // 'generales' | 'recibidas'
};

export default function RequestsTable({
  title,
  fixedFilters,
  showFilters = true,
  filtersUI,
  viewId,
}: Props) {
  const { table, setData: setTableData } = useTanStackTable<RequestItem>({
    tableData: [],
    columnConfig: requestColumns(),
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
      if (fixedFilters?.branch_sender_id !== undefined) out.branch_sender_id = fixedFilters.branch_sender_id;
      if (fixedFilters?.branch_receiver_id !== undefined) out.branch_receiver_id = fixedFilters.branch_receiver_id;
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
      dateField?: 'issue' | 'receipt' | 'delivery';
    }) => {
      startTransition(async () => {
        try {
          setErr(null);
          const normalized: Filters = {
            ...user,
            status: user?.status as RequestStatus | undefined,
          };

          const merged = applyFixed(normalized);
          setLastFilters(merged);

          const hasAny = Object.values(merged).some(
            (v) => v !== undefined && v !== null && String(v).trim() !== ''
          );
          const list =
            viewId === 'generales' && !hasAny
              ? await RequestService.list()
              : await RequestService.list(merged);

          setTableData(list);
        } catch (e: any) {
          setErr(e?.message || 'Error cargando solicitudes');
        }
      });
    },
    [applyFixed, setTableData, viewId]
  );

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleExportPdf = useCallback(async () => {
    try {
      const statusLabel = lastFilters?.status ?? 'Todos';
      const dateField = lastFilters?.dateField ?? 'issue';
      const startDate = lastFilters?.startDate;
      const endDate = lastFilters?.endDate;

      const senderLabel =
        viewId === 'generales'
          ? (lastFilters?.branch_sender_id ? `#${lastFilters.branch_sender_id}` : undefined)
          : undefined; // en 'recibidas' el generador lo sustituye por "Bodega Central"

      const receiverLabel =
        lastFilters?.branch_receiver_id ? `#${lastFilters.branch_receiver_id}` : undefined;

      await generateAdminRequestsPdf(table as any, {
        leftLogo: '/ddriss/MSPAS2.png',
        viewId,
        statusLabel,
        dateField,
        startDate,
        endDate,
        senderLabel,
        receiverLabel,
      });
    } catch (e) {
      console.error('Export PDF error:', e);
    }
  }, [lastFilters, table, viewId]);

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
          viewId={viewId}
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
