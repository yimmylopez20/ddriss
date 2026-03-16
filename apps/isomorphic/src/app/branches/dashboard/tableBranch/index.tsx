// app/branches/dashboard/index.tsx
'use client';

import { useEffect, useState } from 'react';
import { useTanStackTable } from '@core/components/table/custom/use-TanStack-Table';
import Table from '@core/components/table';
import TableFooter from '@core/components/table/footer';
import TablePagination from '@core/components/table/pagination';

import Filters from './filters';
import branchColumns from '@/app/branches/dashboard/tableBranch/column';

import { BranchService, type Branch } from '@/services/branchService';

import ModalButton from '@/app/shared/modal-button-user';
import CreateBranch from '@/app/branches/dashboard/actions/createBranch/create-branch';
import { useModal } from '@/app/shared/modal-views/use-modal-user';
import RequireRole from '@/components/auth/RequireRole';
import { useAuth } from '@/contexts/AuthContext'; 

export default function BranchesIndex() {
  const { openModal } = useModal?.() ?? { openModal: () => {} };
  const { user, loading: authLoading } = useAuth();
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const { table, setData } = useTanStackTable<Branch>({
    tableData: [],
    columnConfig: branchColumns(user?.role_name),
    options: {
      initialState: { pagination: { pageIndex: 0, pageSize: 10 } },
      meta: ({
        userRole: user?.role_name,
        handleEditRow: (row: Branch) => {
          const isDistrict = Number(row.branch_type_id) === 2;
          openModal({
            view: <CreateBranch mode={isDistrict ? 'district' : 'branch'} branchToEdit={row} />,
            size: 'lg',
            customSize: 720,
            overlayClass: 'bg-black/50 backdrop-blur-sm',
          });
        },

        handleDeleteRow: async (row: Branch) => {
          try {
            const isDistrict = Number(row.branch_type_id) === 2;
            await BranchService.deactivate(row.branch_id, isDistrict);
            setData(prev =>
              prev.map(r => (r.branch_id === row.branch_id ? { ...r, status: false } : r)),
            );
          } catch (e: any) {
            alert(e?.message || 'No se pudo desactivar la sede.');
          }
        },

        handleActivateRow: async (row: Branch) => {
          try {
            const isDistrict = Number(row.branch_type_id) === 2;
            await BranchService.activate(row.branch_id, isDistrict);
            setData(prev =>
              prev.map(r => (r.branch_id === row.branch_id ? { ...r, status: true } : r)),
            );
          } catch (e: any) {
            alert(e?.message || 'No se pudo activar la sede.');
          }
        },

        handleUpdateRow: async (updated: Branch) => {
          try {
            let finalRow = updated;
            if (!updated.municipality || !updated.branch_type) {
              try {
                finalRow = await BranchService.getById(updated.branch_id);
              } catch {
                finalRow = updated;
              }
            }
            setData(prev =>
              prev.map(r => (r.branch_id === finalRow.branch_id ? { ...r, ...finalRow } : r)),
            );
          } catch {}
        },
      }) as any,
    },
  });

  // Sincroniza el meta del table con el rol y ajusta la visibilidad de la columna de acciones.
  useEffect(() => {
    if (!table) return;
    if (authLoading) return;

    const roleName = user?.role_name ?? null;
    table.setOptions(prev => {
      const currentRole = (prev.meta as any)?.userRole ?? null;
      if (currentRole === roleName) return prev;
      return {
        ...prev,
        meta: {
          ...(prev.meta as any),
          userRole: roleName,
        },
      };
    });

    const forbiddenActionRoles = ['Auxiliar de bodega'];
    const showActions = roleName ? !forbiddenActionRoles.includes(roleName) : false;
    table.setColumnVisibility({ actions: showActions });
  }, [table, user?.role_name, authLoading]);

  const fetchData = async () => {
    try {
      setLoading(true);
      setErr(null);
      const list = await BranchService.getAll();
      setData(list);
    } catch (e: any) {
      setErr(e?.message || 'Error cargando sedes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();

    const handler = (ev: Event) => {
      const ce = ev as CustomEvent;
      const incoming: Branch | null = ce?.detail?.branch || null;

      if (incoming) {
        (async () => {
          let finalRow = incoming;
          if (!incoming.municipality || !incoming.branch_type) {
            try {
              finalRow = await BranchService.getById(incoming.branch_id);
            } catch {}
          }
          setData(prev => {
            const exists = prev.some(r => r.branch_id === finalRow.branch_id);
            return exists
              ? prev.map(r => (r.branch_id === finalRow.branch_id ? { ...r, ...finalRow } : r))
              : [finalRow, ...prev];
          });
        })();
        return;
      }

      fetchData();
    };

    window.addEventListener('branches:updated', handler as EventListener);
    return () => window.removeEventListener('branches:updated', handler as EventListener);
  }, [setData]);

  if (loading) return <div>Cargando sedes…</div>;
  if (err) return <div>Error: {err}</div>;

  return (
    <div className="mt-14">
      <div className="mb-4 flex gap-2 justify-end">
        <ModalButton
          label="Agregar Servicio"
          view={<CreateBranch mode="branch" />}
          size="lg"
          overlayClass="bg-black/50 backdrop-blur-sm"
        />
        <RequireRole forbiddenRoles={['Encargado de bodega']} fallback={<></>}>
          <ModalButton
            label="Agregar Distrito"
            view={<CreateBranch mode="district" />}
            size="lg"
            overlayClass="bg-black/50 backdrop-blur-sm"
          />
        </RequireRole>
      </div>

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
  );
}
