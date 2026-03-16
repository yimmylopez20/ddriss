'use client';

import { useEffect, useState } from 'react';
import Table from '@core/components/table';
import TableFooter from '@core/components/table/footer';
import TablePagination from '@core/components/table/pagination';
import { useTanStackTable } from '@core/components/table/custom/use-TanStack-Table';
import { Modal, Title } from 'rizzui';

import { DemandAverageService, type DemandAverage } from '@/services/demandAverageService';
import Filters from '@/app/demandAverages/dashboard/tableDemand/filters';
import { demandAverageColumns } from '@/app/demandAverages/dashboard/tableDemand/column';
import DemandAverageForm from '@/app/demandAverages/dashboard/components/demandAverageForm';

const PAGE_W = 'mx-auto w-full max-w-[1080px]';

export default function Page() {
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);

  const { table, setData } = useTanStackTable<DemandAverage>({
    tableData: [],
    columnConfig: demandAverageColumns,
    options: {
      autoResetPageIndex: false,
      enableColumnResizing: false,
      initialState: {
        pagination: { pageIndex: 0, pageSize: 10 },
        columnVisibility: {
          branch_id: false,
          branch_type_id: false,
          supply_id: false,
          month: true,
          // month visible por defecto (no lo ocultes aquí)
        },
      },
      meta: {
        // solo desactivar (sin editar)
        handleDeleteRow: async (row: DemandAverage) => {
          try {
            await DemandAverageService.deactivate(row.average_id);
            setData(prev =>
              prev.map(x =>
                x.average_id === row.average_id ? { ...x, estado: 0 as 0 } : x
              )
            );
          } catch (e: any) {
            alert(e?.message || 'No se pudo desactivar el promedio.');
          }
        },
        // no activation supported: only deactivation is allowed
      },
    },
  });

  // cargar datos
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        setErr(null);
  const list = await DemandAverageService.getAll();
        if (!mounted) return;
        setData(list);
      } catch (e: any) {
        if (!mounted) return;
        setErr(e?.message || 'Error cargando promedios');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [setData]);

  // insertar nuevo al crear
  const onCreated = (saved: DemandAverage) => setData(prev => [saved, ...prev]);

  if (loading) return <div className="p-6">Cargando promedios…</div>;
  if (err) return <div className="p-6 text-red-dark">Error: {err}</div>;

  return (
    <section className="p-6">
      <div className={`${PAGE_W} mb-4 flex items-center justify-between`}>
        <h1 className="text-2xl font-semibold">Gestión de Promedios de Demanda</h1>
      </div>

      <div className={`${PAGE_W}`}>
        <Filters table={table} onOpenCreate={() => setCreateOpen(true)} />
      </div>

      <div className={`${PAGE_W} mt-6`}>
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

      {/* Crear promedio */}
      <Modal isOpen={createOpen} onClose={() => setCreateOpen(false)} size="lg">
        <div className="mx-auto w-full max-w-[820px] rounded-2xl bg-white p-8 shadow-xl">
          <Title as="h4" className="mb-6 text-xl font-semibold">
            Nuevo promedio
          </Title>
          <DemandAverageForm
            mode="create"
            onSuccess={(saved) => {
              onCreated(saved);
              setCreateOpen(false);
            }}
            onCancel={() => setCreateOpen(false)}
            submitLabel="Crear promedio"
          />
        </div>
      </Modal>
    </section>
  );
}
