'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Table from '@core/components/table';
import TableFooter from '@core/components/table/footer';
import TablePagination from '@core/components/table/pagination';
import { useTanStackTable } from '@core/components/table/custom/use-TanStack-Table';
import { Button, Title } from 'rizzui';
import { PiPlusBold } from 'react-icons/pi';

import { movementColumns } from './column';
import Filters from './filters';
import {
  MovementService,
  type MovementItem,
  type ListMovementFilters,
} from '@/services/movementService';
import MovementCreateModal from '@/app/movements/dashboard/components/movementForm';
import { useAuth } from '@/contexts/AuthContext';

export default function MovementsPage() {
  const [err, setErr] = useState<string | null>(null);
  const { user } = useAuth();
  const userRoleName = user?.role_name;
  const hidePrices = userRoleName === 'Encargado de bodega' || userRoleName === 'Auxiliar de bodega';
  const hideActions = userRoleName === 'Encargado de bodega' || userRoleName === 'Auxiliar de bodega';

  // 1) Estados separados: primera carga vs fetching subsecuente
  const [isInitLoading, setIsInitLoading] = useState(true);
  const [isFetching, setIsFetching] = useState(false);

  const [pendingFilters, setPendingFilters] = useState<ListMovementFilters | undefined>(undefined);
  const [openCreate, setOpenCreate] = useState(false);

  const { table, setData } = useTanStackTable<MovementItem>({
    tableData: [],
    columnConfig: movementColumns,
    options: {
      autoResetPageIndex: false,
      initialState: {
        pagination: { pageIndex: 0, pageSize: 10 },
        columnVisibility: {
          branch: false,
          movement_type: false,
          supply: false,
          branch_type_id: false,
          requisition_no: false,
          reference_document: false,
          ...(hidePrices ? { unit_price: false, total_price: false } : {}),
          ...(hideActions ? { actions: false } : {}),
        },
      },
      enableColumnResizing: false,
      meta: {
        handleCancelRow: async (row: MovementItem) => {
          const ok = confirm(`¿Cancelar el movimiento #${row.movement_id}?`);
          if (!ok) return;
          try {
            await MovementService.cancelManualEntry(row.movement_id);
            setData(prev =>
              prev.map(x => (x.movement_id === row.movement_id ? { ...x, status: 0 as 0 } : x))
            );
          } catch (e: any) {
            alert(e?.message || 'No se pudo cancelar el movimiento.');
          }
        },
      },
    },
  });

  // combine flags into a single stable dependency to avoid changing dependency array length between renders
  const visibilityKey = `${hidePrices ? '1' : '0'}-${hideActions ? '1' : '0'}`;

  useEffect(() => {
    const up = table.getColumn?.('unit_price');
    const tp = table.getColumn?.('total_price');
    const act = table.getColumn?.('actions');
    if (up) up.toggleVisibility(!hidePrices);
    if (tp) tp.toggleVisibility(!hidePrices);
    if (act) act.toggleVisibility(!hideActions);
  }, [table, visibilityKey]);

  
  const reqIdRef = useRef(0);

  const load = useCallback(async (filters?: ListMovementFilters, isFirst = false) => {
    const myReq = ++reqIdRef.current;
    try {
      setErr(null);
      if (isFirst) setIsInitLoading(true);
      else setIsFetching(true);

      console.log('[MovementsPage] loading with filters:', filters);
      
      // Extraer branch_type_id para filtrado frontend, no enviarlo al backend
      const { branch_type_id, ...backendFilters } = filters || {};
      
      const list = await MovementService.list(backendFilters);
      console.log('[MovementsPage] server returned', Array.isArray(list) ? list.length : list);

      if (myReq !== reqIdRef.current) return;
      
      let mapped = Array.isArray(list)
        ? list.map((it: any) => ({ ...(it || {}), id: (it && (it.id ?? it.movement_id)) }))
        : list;

      // Filtrado frontend por branch_type_id
      if (branch_type_id && Array.isArray(mapped)) {
        mapped = mapped.filter((item: any) => {
          const branchTypeId = item?.branch?.branch_type_id;
          return branchTypeId === branch_type_id;
        });
        console.log('[MovementsPage] filtered by branch_type_id:', branch_type_id, 'result count:', mapped.length);
      }

      setData(mapped as any);
      try {
        table.setOptions?.((prev: any) => ({ ...(prev ?? {}), data: mapped }));
      } catch (e) {
      }

      try {
        table.resetColumnFilters?.();
      } catch (e) {
      }

      try {
        table.setPageIndex?.(0);
      } catch (e) {
      }
      console.log('[MovementsPage] setData called with sample:', Array.isArray(mapped) ? mapped.slice(0, 3) : mapped);
      setTimeout(() => {
        try {
          console.log('[MovementsPage] table.getRowModel().rows.length after setData:', table.getRowModel().rows.length);
          console.log('[MovementsPage] table.options.data length:', (table as any).options?.data?.length);
          try { console.log('[MovementsPage] table.getState():', table.getState()); } catch (e) {}
        } catch (e) {
          console.error('[MovementsPage] error reading table row model after setData', e);
        }
      }, 120);
    } catch (e: any) {
      if (myReq !== reqIdRef.current) return;
      setErr(e?.message || 'Error cargando movimientos');
    } finally {
      if (myReq !== reqIdRef.current) return;
      if (isFirst) setIsInitLoading(false);
      else setIsFetching(false);
    }
  }, [setData, table]);

  // primera carga
  useEffect(() => { load(undefined, true); }, [load]);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => load(pendingFilters, false), 350);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [pendingFilters, load]);

  if (isInitLoading) return <div className="p-6">Cargando movimientos…</div>;
  if (err) return <div className="p-6">Error: {err}</div>;

  return (
    <section className="relative space-y-4 p-6">
      {/* overlay solo cuando se está “refetching” */}
      {isFetching && (
        <div className="pointer-events-none absolute inset-0 z-10 rounded-md bg-white/60 backdrop-blur-sm">
          <div className="absolute left-1/2 top-4 -translate-x-1/2 text-sm text-gray-600">
            Actualizando…
          </div>
        </div>
      )}

      <div className="mb-2 flex items-center justify-between">
        <Title as="h1" className="text-2xl font-semibold">Gestión de Movimientos</Title>
      </div>

      <Filters
        table={table}
        isAdmin
        onApplyFilters={(f) => setPendingFilters(f)}
      />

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

      {openCreate && (
        <MovementCreateModal
          onClose={() => setOpenCreate(false)}
          onCreated={() => {
            load(pendingFilters, false);
            setOpenCreate(false);
          }}
        />
      )}
    </section>
  );
}
