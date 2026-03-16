'use client';

import { useEffect, useState } from 'react';
import Table from '@core/components/table';
import TableFooter from '@core/components/table/footer';
import TablePagination from '@core/components/table/pagination';
import { useTanStackTable } from '@core/components/table/custom/use-TanStack-Table';
import { Modal, Title } from 'rizzui';
import { toast } from 'react-hot-toast';
import ModalBase from '@/app/request/[request_id]/modal';

import { DemandAverageService, type DemandAverage } from '@/services/demandAverageService';
import Filters from '@/app/demandAverages/dashboard/districtAverages/filters';
import { demandAverageColumns } from '@/app/demandAverages/dashboard/districtAverages/column';
import DemandAverageForm from '@/app/demandAverages/dashboard/components/demandAverageForm';

export default function Page() {
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [alreadySent, setAlreadySent] = useState(false);
  const [checkingSent, setCheckingSent] = useState(true);

  // current month name in Spanish (e.g. "Octubre 2025")
  const now = new Date();
  const monthName = now.toLocaleString('es-ES', { month: 'long' });
  const capitalizedMonth = monthName.charAt(0).toUpperCase() + monthName.slice(1);
  const year = now.getFullYear();

  const safeColumns = demandAverageColumns.filter((c: any) => (c?.id ?? (c as any).header) !== 'actions');

  const { table, setData } = useTanStackTable<DemandAverage>({
    tableData: [],
    columnConfig: safeColumns,
    options: {
      autoResetPageIndex: false,
      initialState: { pagination: { pageIndex: 0, pageSize: 10 } },
      enableColumnResizing: false,
      meta: {

      },
    },
  });

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        setErr(null);

        const auto = await DemandAverageService.automatic();
        if (!mounted) return;

        const mapped: DemandAverage[] = auto.map(a => ({
          average_id: 0,
          average: a.average,
          estado: true,
          supply_id: Number(a.supply_id),
          branch_id: 0,
          supply: {
            supply_code: a.supply_code,
            supply_name: a.supply_name,
          },
        }));
        setData(mapped);
      } catch (e: any) {
        if (!mounted) return;
        setErr(e?.message || 'Error cargando promedios');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [setData]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setCheckingSent(true);
        const list = await DemandAverageService.getAll(); 
        if (!mounted) return;
        const now = new Date();
        const hasThisMonth = list.some((it: any) => {
          if (!it?.month) return false;
          const d = new Date(it.month);
          return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
        });
        setAlreadySent(Boolean(hasThisMonth));
      } catch (err) {

      } finally {
        if (mounted) setCheckingSent(false);
      }
    })();
    return () => { mounted = false; };
  }, []);


  const sendAverages = async () => {
    try {
      setSending(true);
      const rows = table.getRowModel().rows.map(r => r.original as any);
      if (!rows || rows.length === 0) {
        toast.error('No hay promedios para enviar');
        return false;
      }

      const payload = {
        data: rows.map((r: any) => ({ supply_id: Number(r.supply_id), average: Number(r.average) })),
      };

      await DemandAverageService.createAutomatic(payload);
      try {
        const auto = await DemandAverageService.automatic();
        const mapped: DemandAverage[] = auto.map(a => ({
          average_id: 0,
          average: a.average,
          estado: true,
          supply_id: Number(a.supply_id),
          branch_id: 0,
          supply: {
            supply_code: a.supply_code,
            supply_name: a.supply_name,
          },
        }));
        setData(mapped);
      } catch (e) {

      }

      try {
        const list = await DemandAverageService.getAll();
        const now = new Date();
        const hasThisMonth = list.some((it: any) => {
          if (!it?.month) return false;
          const d = new Date(it.month);
          return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
        });
        setAlreadySent(Boolean(hasThisMonth));
      } catch (e) {
        setAlreadySent(true);
      }

      toast.success('Promedios enviados');
      return true;
    } catch (err: any) {
      toast.error(err?.message || 'Error al enviar promedios');
      return false;
    } finally {
      setSending(false);
    }
  };


  if (loading) return <div className="p-6">Cargando promedios…</div>;
  if (err) return <div className="p-6 text-red-dark">Error: {err}</div>;

  return (
    <section className="p-6">
      <h1 className="mb-6 text-2xl font-semibold">Promedios de demanda — {capitalizedMonth} {year}</h1>

      <div className="mt-4">
        <div className="flex items-center justify-between mb-4 gap-4">
          <div className="flex-1">
            <Filters table={table} />
          </div>
          <div className="shrink-0">
            <div>
              <button
                type="button"
                disabled={sending || alreadySent}
                onClick={() => {
                  if (alreadySent) {
                    toast.error('Los promedios de este mes ya fueron enviados');
                    return;
                  }
                  setConfirmOpen(true);
                }}
                className="inline-flex items-center gap-2 px-3 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-60"
              >
                {sending ? 'Enviando…' : 'Enviar promedios'}
              </button>
              {alreadySent && (
                <p className="mt-1 text-sm text-red-600">Los promedios de este mes ya fueron enviados</p>
              )}
            </div>
          </div>
        </div>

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

      {/* confirmation modal for sending averages */}
      <ModalBase open={confirmOpen} onClose={() => setConfirmOpen(false)} size="sm">
        <div className="space-y-4">
          <Title>Confirmar envío</Title>
          <p>¿Deseas enviar los promedios mostrados en la tabla? Se enviarán <strong>{table.getRowModel().rows.length}</strong> filas.</p>
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              className="px-3 py-2 rounded-md border"
              onClick={() => setConfirmOpen(false)}
              disabled={sending}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="px-3 py-2 rounded-md bg-blue-600 text-white disabled:opacity-60"
              onClick={async () => {
                const ok = await sendAverages();
                if (ok) setConfirmOpen(false);
              }}
              disabled={sending}
            >
              {sending ? 'Enviando…' : 'Confirmar'}
            </button>
          </div>
        </div>
      </ModalBase>

    </section>
  );
}
