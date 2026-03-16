'use client';

import { useEffect, useState } from 'react';
import { useTanStackTable } from '@core/components/table/custom/use-TanStack-Table';
import Table from '@core/components/table';
import TableFooter from '@core/components/table/footer';
import TablePagination from '@core/components/table/pagination';
import Filters from './filters'; 
import { basicUserColumns, User } from '@/app/user/dashboard/tableUser/columns';
import { UserService } from '@/services/userService';
import RequireRole from '@/components/auth/RequireRole';

export default function UsersTable() {
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const { table, setData } = useTanStackTable<User>({
    tableData: [],
    columnConfig: basicUserColumns,
    options: {
      initialState: {
        pagination: {
          pageIndex: 0,
          pageSize: 10,
        },
      },
      meta: {
        handleDeleteRow: async (row: User) => {
          try {
            await UserService.deactivate(row.user_id);
            setData(prev =>
              prev.map(r => (r.user_id === row.user_id ? { ...r, status: false } : r)),
            );
          } catch (e: any) {
            alert(e?.message || 'No se pudo desactivar el usuario.');
          }
        },
        handleActivateRow: async (row: User) => {
          try {
            await UserService.activate(row.user_id);
            setData(prev =>
              prev.map(r => (r.user_id === row.user_id ? { ...r, status: true } : r)),
            );
          } catch (e: any) {
            alert(e?.message || 'No se pudo activar el usuario.');
          }
        },
        handleUpdateRow: async (updatedUser: User) => {
          try {
            let finalUser = updatedUser;
            if (!updatedUser.role || !updatedUser.branch) {
              try {
                finalUser = await UserService.getById(updatedUser.user_id);
              } catch (e) {
                finalUser = updatedUser;
              }
            }
            setData(prev => prev.map(r => (r.user_id === finalUser.user_id ? { ...r, ...finalUser } : r)));
          } catch (e: any) {
            console.error('Error actualizando fila', e);
          }
        },
      },
      enableColumnResizing: false,
    },
  });

  const fetchUsers = async () => {
  try {
    setLoading(true);
    setErr(null);
    const users = await UserService.getAll();
    setData(users);
  } catch (e: any) {
    setErr(e?.message || 'Error cargando usuarios');
  } finally {
    setLoading(false);
  }
};

useEffect(() => {
  fetchUsers();

  const handler = (ev: Event) => {
    try {
      const custom = ev as CustomEvent;
      if (custom?.detail && (custom.detail.userId || custom.detail.user)) {
        const incoming = custom.detail.user || null;
        const userId = custom.detail.userId || (incoming ? incoming.user_id : null);

        if (incoming && userId) {
          (async () => {
            let finalUser = incoming;
            if (!incoming.role || !incoming.branch) {
              try {
                finalUser = await UserService.getById(incoming.user_id);
              } catch (e) {
                finalUser = incoming;
              }
            }
            setData(prev => {
              const exists = prev.some(r => r.user_id === finalUser.user_id);
              if (exists) {
                return prev.map(r => (r.user_id === finalUser.user_id ? { ...r, ...finalUser } : r));
              }
              return [finalUser, ...prev];
            });
          })();
          return;
        }

        if (userId) {
          (async () => {
            try {
              const u = await UserService.getById(userId);
              setData(prev => {
                const exists = prev.some(r => r.user_id === u.user_id);
                if (exists) return prev.map(r => (r.user_id === u.user_id ? { ...r, ...u } : r));
                return [u, ...prev];
              });
            } catch (e) {
              fetchUsers();
            }
          })();
          return;
        }
      }
    } catch (e) {
    }
    fetchUsers();
  };
  window.addEventListener('users:updated', handler as EventListener);
  return () => window.removeEventListener('users:updated', handler as EventListener);
}, [setData]);

  if (loading) return <div>Cargando usuarios…</div>;
  if (err) return <div>Error: {err}</div>;

  return (
    <RequireRole forbiddenRoles={["Auxiliar de bodega"]} forbiddenRoleIds={[5]}>
      <div className="mt-14">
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
    </RequireRole>
  );
}