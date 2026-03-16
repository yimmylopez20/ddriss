'use client';

import { useEffect, useState } from 'react';
import Table from '@core/components/table';
import TableFooter from '@core/components/table/footer';
import TablePagination from '@core/components/table/pagination';
import { useTanStackTable } from '@core/components/table/custom/use-TanStack-Table';

import { getBasicEntryColumns } from '@/app/entries/dashboard/tableEntry/column';
import { useAuth } from '@/contexts/AuthContext';
import { useMemo } from 'react';
import Filters from '@/app/entries/dashboard/tableEntry/filters';

import { EntryService, type Entry } from '@/services/entryService';
import Link from 'next/link';
import { Button, Title } from 'rizzui';
import { PiPlusBold, PiPrinterDuotone } from 'react-icons/pi'; // 👈 importar icono

export default function EntriesPage() {
  const { user } = useAuth();
  const roleName = (user as any)?.role_name as string | undefined;
  const columns = useMemo(() => getBasicEntryColumns(roleName), [roleName]);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [printing, setPrinting] = useState(false); // 👈 estado opcional mientras genera PDF

  const { table, setData } = useTanStackTable<Entry>({
    tableData: [],
    columnConfig: columns,
    options: {
      autoResetPageIndex: false,
      initialState: {
        pagination: { pageIndex: 0, pageSize: 10 },
        columnVisibility: { branch: false, branch_type_id: false, branch_id: false },
      },
      enableColumnResizing: false,
      globalFilterFn: (row, _columnId, filterValue) => {
        const term = String(filterValue ?? '').toLowerCase();
        if (!term) return true;
        const doc = (row.original.reference_document || '').toLowerCase();
        const sede = (row.original.branch?.branch_name || '').toLowerCase();
        return doc.includes(term) || sede.includes(term);
      },
      meta: {
        handleCancelRow: async (row: Entry) => {
          await EntryService.cancel(row.entry_id);
          setData(prev =>
            prev.map(x => (x.entry_id === row.entry_id ? { ...x, status: 0 as 0 } : x))
          );
        },
      },
    },
  });

  // Carga inicial
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        setErr(null);
        const list = await EntryService.list();
        if (!mounted) return;
        setData(list);
      } catch (e: any) {
        if (!mounted) return;
        setErr(e?.message || 'Error cargando entradas');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [setData]);

  // 👇 handler para imprimir
  const handlePrint = async () => {
    try {
      setPrinting(true);
      const mod = await import('@/pdf/generatePdf/entriesReport');
      await mod.generateEntriesPdf(table);
    } catch (e: any) {
      console.error(e);
      alert(e?.message || 'No se pudo generar el PDF.');
    } finally {
      setPrinting(false);
    }
  };

  if (loading) return <div className="p-6">Cargando entradas…</div>;
  if (err) return <div className="p-6">Error: {err}</div>;

  // filas visibles (para deshabilitar botón si no hay nada que exportar)
  const visibleCount = table.getFilteredRowModel().rows.length;

  return (
    <section className="p-6">
      <div className="mb-6 flex items-center justify-between gap-3">
        <Title as="h1" className="text-2xl font-semibold">
          Gestión de Entradas
        </Title>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={handlePrint}
            disabled={printing || visibleCount === 0}
            title={visibleCount === 0 ? 'No hay filas para exportar' : 'Imprimir / Exportar PDF'}
          >
            <PiPrinterDuotone className="me-2 size-[18px]" />
            {printing ? 'Generando…' : 'Imprimir reporte'}
          </Button>

          <Link href="/entries/dashboard/createEntry" className="inline-flex">
            <Button>
              <PiPlusBold className="me-2 size-[18px]" /> Nueva Entrada
            </Button>
          </Link>
        </div>
      </div>

      <div className="mt-4">
        <Filters table={table} />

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
    </section>
  );
}
