 'use client';

import { createColumnHelper, ColumnDef } from '@tanstack/react-table';
import { useEffect, useState } from 'react';
import { getStatusBadge } from '@core/components/table-utils/get-status-badge-user';
import { STATUSES } from '@/data/users-data';
import TableRowActionGroup from '@core/components/table-utils/table-row-action-group-user';
import ModalButton from '@/app/shared/modal-button';
import CreateUser from '../actions/createUser/create-user';
import { useModal } from '@/app/shared/modal-views/use-modal-user';
import { UserService } from '@/services/userService';
import toast from 'react-hot-toast';
import { Button } from 'rizzui';

export type User = {
  user_id: number;
  names: string;
  last_names: string;
  phone: string;
  email: string;
  username: string;
  password: string;
  status: boolean;
  mustChangePassword: boolean;
  role_id: number;
  branch_id: number;

  role?: { role_name: string } | null;
  branch?: { branch_name: string } | null;
};

const columnHelper = createColumnHelper<User>();

function UserActionCell({ row, meta }: { row: any; meta: any }) {
  const { openModal } = useModal();
  
  function ShowTempPassword({ temp }: { temp: string }) {
    const { closeModal } = useModal();
    const [visibleSeconds, setVisibleSeconds] = useState<number>(20);

    useEffect(() => {
      if (!visibleSeconds) {
        closeModal();
        return;
      }
      const t = setInterval(() => {
        setVisibleSeconds((s) => s - 1);
      }, 1000);
      return () => clearInterval(t);
    }, [visibleSeconds, closeModal]);

    return (
      <div className="p-6">
        <div className="col-span-full flex items-center justify-between">
          <h4 className="text-lg font-semibold">Cambiar contraseña</h4>
        </div>
        <div className="mt-4 rounded-md border p-4 bg-yellow-50 dark:bg-yellow-900">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-yellow-800 dark:text-yellow-200">Contraseña temporal</div>
              <div className="mt-2 font-mono text-lg text-gray-900 dark:text-gray-100">{temp}</div>
              <div className="text-xs text-gray-600 dark:text-gray-300 mt-1">Cópiala y entrégasela al empleado. Se ocultará en {visibleSeconds}s.</div>
            </div>
            <div className="flex flex-col items-end gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  navigator.clipboard?.writeText(temp).catch(() => {});
                  toast.success('Contraseña copiada');
                }}
                aria-label="Copiar contraseña temporal"
              >
                Copiar
              </Button>
              <Button
                onClick={() => {
                  closeModal();
                }}
                aria-label="Cerrar"
              >
                Listo
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-2">
      <TableRowActionGroup
        onEdit={() =>
          (function () {
            console.log('[columns] edit clicked for user_id ->', row.original.user_id);
            openModal({
                view: (
                  <CreateUser
                    userToEdit={{
                      user_id: row.original.user_id,
                      names: row.original.names,
                      last_names: row.original.last_names,
                      phone: row.original.phone,
                      email: row.original.email,
                      username: row.original.username,
                      role_id: row.original.role_id,
                      branch_id: row.original.branch_id,
                    }}
                  />
                ),
                customSize: 780,
                size: 'lg',
                // match the same overlay used by the "Agregar Nuevo Usuario" button
                overlayClass: 'bg-black/50 backdrop-blur-sm',
              });
          })()
        }
        onActivate={!row.original.status ? () => (meta as any)?.handleActivateRow?.(row.original) : undefined}
        onExchange={async () => {
          try {
            const username = row.original.username;
            // call service
            const temp = await UserService.resetPassword(username);

            // show modal with temp password and copy/timeout (reuse UI pattern from CreateUser)
            openModal({
              view: <ShowTempPassword temp={temp} />,
              size: 'sm',
              overlayClass: 'bg-black/50 backdrop-blur-sm',
            });
          } catch (err: any) {
            console.error('Error reseteando contraseña', err);
            toast.error(err?.message || 'Error al resetear contraseña');
          }
        }}
  onDelete={row.original.status ? () => meta?.handleDeleteRow?.(row.original) : undefined}
        deletePopoverTitle="Desactivar usuario"
        deletePopoverDescription={`¿Seguro que quieres desactivar a "${row.original.username}"?`}
      />
    </div>
  );
}

export const basicUserColumns: ColumnDef<User, any>[] = [
  columnHelper.display({
    id: 'fullName',
    size: 320,
    header: 'EMPLEADO',
    enableSorting: false,
    cell: ({ row }) => (
      <div className="flex flex-col">
        <span className="font-medium">
          {row.original.names} {row.original.last_names}
        </span>
        <span className="text-sm opacity-70">{row.original.email}</span>
      </div>
    ),
  }),

  columnHelper.accessor('username', {
    id: 'username',
    size: 180,
    header: 'USUARIO',
    cell: (info) => <>{info.getValue()}</>,
  }),

  columnHelper.accessor('phone', {
    id: 'phone',
    size: 150,
    header: 'Teléfono',
    cell: (info) => <>{info.getValue()}</>,
  }),

 columnHelper.accessor((row) => row.role?.role_name ?? '', {
  id: 'role',
  size: 160,
  header: 'Rol',
  // Use exact match filter (case-insensitive). Support array of selected roles (multi-select).
  filterFn: (row, columnId, filterValue) => {
    const cellVal = String(row.getValue(columnId) ?? '').trim().toLowerCase();
    if (!filterValue) return true;
    if (Array.isArray(filterValue)) {
      if (filterValue.length === 0) return true;
      return filterValue.some((fv: any) => String(fv ?? '').trim().toLowerCase() === cellVal);
    }
    return String(filterValue ?? '').trim().toLowerCase() === cellVal;
  },
  cell: ({ row }) => <>{row.original.role?.role_name ?? `#${row.original.role_id}`}</>,
}),

  columnHelper.accessor((row) => row.branch?.branch_name ?? '', {
    id: 'branch_name',
    size: 180,
    header: 'Sede',
    // exact match filter (case-insensitive). Support array of selected branches (multi-select)
    filterFn: (row, columnId, filterValue) => {
      const cellVal = String(row.getValue(columnId) ?? '').trim().toLowerCase();
      if (!filterValue) return true;
      if (Array.isArray(filterValue)) {
        if (filterValue.length === 0) return true;
        return filterValue.some((fv: any) => String(fv ?? '').trim().toLowerCase() === cellVal);
      }
      return String(filterValue ?? '').trim().toLowerCase() === cellVal;
    },
    cell: (info) => <>{info.getValue() ?? `#${info.row.original.branch_id}`}</>,
  }),

  columnHelper.accessor((row) => (row.status ? STATUSES.Active : STATUSES.Deactivated), {
    id: 'status',
    size: 150,
    header: 'Estado',
  cell: ({ row }) => getStatusBadge(row.original.status ? 'active' : 'deactivated'),
  }),
  columnHelper.display({
  id: 'actions',
  size: 150,
  header: 'Acciones',
  cell: ({
    row,
    table: {
      options: { meta },
    },
  }) => {
    return <UserActionCell row={row} meta={meta} />;
  },
}),

];