'use client';

import { useEffect, useState } from 'react';
import Table from '@core/components/table';
import TableFooter from '@core/components/table/footer';
import TablePagination from '@core/components/table/pagination';
import { useTanStackTable } from '@core/components/table/custom/use-TanStack-Table';
import { Modal, Title } from 'rizzui';

import { DivisionService, type Division } from '@/services/divisionService';
import Filters from '@/app/divisions/dashboard/tableDivision/filters';
import DivisionForm from '@/app/divisions/dashboard/components/divisionForm';
import { getBasicDivisionColumns } from '@/app/divisions/dashboard/tableDivision/column';
import { useAuth } from '@/contexts/AuthContext';

export default function Page() {
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [editOpen, setEditOpen] = useState(false);
  const [editing, setEditing] = useState<Division | null>(null);

  const { user } = useAuth();
  const columns = getBasicDivisionColumns(user?.role_name);

  const { table, setData } = useTanStackTable<Division>({
    tableData: [],
    columnConfig: columns,
    options: {
      autoResetPageIndex: false,
      initialState: { pagination: { pageIndex: 0, pageSize: 10 } },
      enableColumnResizing: false,
      meta: {
        userRole: user?.role_name,
        handleDeleteRow: async (row: Division) => {
          try {
            await DivisionService.deactivate(row.division_id);
            setData(prev =>
              prev.map(x =>
                x.division_id === row.division_id ? { ...x, status: 0 as 0 } : x
              )
            );
          } catch (e: any) {
            alert(e?.message || 'No se pudo desactivar la división.');
          }
        },
        handleActivateRow: async (row: Division) => {
          try {
            await DivisionService.activate(row.division_id);
            setData(prev =>
              prev.map(x =>
                x.division_id === row.division_id ? { ...x, status: 1 as 1 } : x
              )
            );
          } catch (e: any) {
            alert(e?.message || 'No se pudo activar la división.');
          }
        },
        handleEditRow: (row: Division) => {
          setEditing(row);
          setEditOpen(true);
        },
      } as any,
    },
  });

  // Controlar visibilidad de la columna de acciones basado en el rol
  useEffect(() => {
    if (table) {
      const forbiddenActionRoles = ['Encargado de bodega', 'Auxiliar de bodega'];
      const showActions = user?.role_name ? !forbiddenActionRoles.includes(user.role_name) : false;
      table.setColumnVisibility({ actions: showActions });
    }
  }, [user?.role_name, table]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        setErr(null);
        const list = await DivisionService.getAll();
        if (!mounted) return;
        setData(list);
      } catch (e: any) {
        if (!mounted) return;
        setErr(e?.message || 'Error cargando divisiones');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [setData]);

  const onCreated = (saved: Division) => setData(prev => [saved, ...prev]);

  const onEdited = (saved: Division) => {
    setData(prev => prev.map(x => (x.division_id === saved.division_id ? { ...x, ...saved } : x)));
    setEditOpen(false);
    setEditing(null);
  };

  if (loading) return <div>Cargando divisiones…</div>;
  if (err) return <div>Error: {err}</div>;

  return (
    <section className="p-6">
      <h1 className="mb-6 text-2xl font-semibold">Gestión de Divisiones</h1>

      <div className="mt-4">
        <Filters table={table} onCreated={onCreated} />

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

      {/* Modal de edición */}
      <Modal
        isOpen={editOpen}
        onClose={() => {
          setEditOpen(false);
          setEditing(null);
        }}
        size="lg"
      >
        <div className="mx-auto w-full max-w-[720px] rounded-2xl bg-white p-8 shadow-xl">
          <Title as="h4" className="mb-6 text-xl font-semibold">Editar división</Title>

          {editing && (
            <DivisionForm
              mode="edit"
              initial={editing}
              onSuccess={onEdited}
              onCancel={() => {
                setEditOpen(false);
                setEditing(null);
              }}
              submitLabel="Guardar cambios"
            />
          )}
        </div>
      </Modal>
    </section>
  );
}
