'use client';

import React, { useEffect, useState } from 'react';
import Table from '@core/components/table';
import TableFooter from '@core/components/table/footer';
import TablePagination from '@core/components/table/pagination';
import { useTanStackTable } from '@core/components/table/custom/use-TanStack-Table';
import { getBasicSupplyColumns } from '@/app/supplies/dashboard/tableSupplies/column';
import { useAuth } from '@/contexts/AuthContext';
import Filters from '@/app/supplies/dashboard/tableSupplies/filters';
import { SupplyService, type Supply } from '@/services/supplyService';
import { DivisionService, type Division } from '@/services/divisionService';
import { Modal, Title } from 'rizzui';
import SupplyForm from '@/app/supplies/dashboard/components/supplyForm';

// Separate component to ensure table initializes with correct columns
function SuppliesTable({ userRoleName }: { userRoleName?: string }) {
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [divisionOptions, setDivisionOptions] = useState<{ value: number; label: string }[]>([]);

  const [editOpen, setEditOpen] = useState(false);
  const [editing, setEditing] = useState<Supply | null>(null);

  // Generate columns with user role - this will only run once when component mounts
  const columns = React.useMemo(() => {
    console.log('Generating columns for role:', userRoleName);
    return getBasicSupplyColumns(userRoleName);
  }, [userRoleName]);

  const { table, setData } = useTanStackTable<Supply>({
    tableData: [],
    columnConfig: columns,
    options: {
      autoResetPageIndex: false,
      initialState: { pagination: { pageIndex: 0, pageSize: 10 } },
      enableColumnResizing: false,
      meta: {
        userRole: userRoleName,
        // Desactivar
        handleDeleteRow: async (row: Supply) => {
          try {
            await SupplyService.deactivate(row.supply_id);
            setData(prev =>
              prev.map(x => (x.supply_id === row.supply_id ? { ...x, status: 0 as any } : x))
            );
          } catch (e: any) {
            alert(e?.message || 'No se pudo desactivar el insumo.');
          }
        },
        // Reactivar  ✅
        handleActivateRow: async (row: Supply) => {
          try {
            await SupplyService.activate(row.supply_id);
            setData(prev =>
              prev.map(x => (x.supply_id === row.supply_id ? { ...x, status: 1 as any } : x))
            );
          } catch (e: any) {
            alert(e?.message || 'No se pudo activar el insumo.');
          }
        },
        // Editar (abre modal)
        handleEditRow: (row: Supply) => {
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
      const showActions = userRoleName ? !forbiddenActionRoles.includes(userRoleName) : false;
      table.setColumnVisibility({ actions: showActions });
    }
  }, [userRoleName, table]);

  // Cargar insumos
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        setErr(null);
        const list = await SupplyService.getAll();
        if (!mounted) return;
        const items = Array.isArray(list) ? list : (list as any)?.data ?? [];
        setData(items);
      } catch (e: any) {
        if (!mounted) return;
        setErr(e?.message || 'Error cargando insumos');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [setData]);

  // Cargar divisiones para filtros/form
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const divs: Division[] = await DivisionService.getAll();
        if (!mounted) return;
        setDivisionOptions(divs.map(d => ({ value: d.division_id, label: d.division_name })));
      } catch {
        if (!mounted) return;
        setDivisionOptions([]);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Callback al guardar edición en el modal
  const onEdited = (saved: Supply) => {
    setData(prev => prev.map(x => (x.supply_id === saved.supply_id ? { ...x, ...saved } : x)));
    setEditOpen(false);
    setEditing(null);
  };

  if (loading) return <div>Cargando insumos…</div>;
  if (err) return <div>Error: {err}</div>;

  return (
    <>
      <div className="mt-4">
        <Filters
          table={table}
          divisions={divisionOptions}
          onCreated={(saved) => setData(prev => [saved, ...prev])}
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
        <div className="mx-auto w-full max-w-[820px] rounded-2xl bg-white p-8 shadow-xl">
          <Title as="h4" className="mb-6 text-xl font-semibold">
            Editar insumo
          </Title>

          {editing && (
            <SupplyForm
              mode="edit"
              initial={editing}
              divisions={divisionOptions}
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
    </>
  );
}

export default function SuppliesTablePage() {
  // auth must be read before initializing the table so columns are configured correctly
  const { user, loading: authLoading } = useAuth();

  // Wait for auth to load before rendering to ensure correct column visibility
  if (authLoading) return <div>Cargando autenticación…</div>;

  return (
    <section className="p-6">
      <h1 className="mb-6 text-2xl font-semibold">Gestión de Insumos</h1>
      <SuppliesTable userRoleName={user?.role_name} />
    </section>
  );
}
