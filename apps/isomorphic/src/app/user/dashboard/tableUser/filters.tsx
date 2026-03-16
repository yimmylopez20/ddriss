'use client';

import { useEffect, useState } from 'react';
import { STATUSES } from '@/data/users-data';
import { Badge, Box, Button, Flex, Input, Text, Title } from 'rizzui';
import StatusField from '@core/components/controlled-table/status-field';
import { type Table as ReactTableType } from '@tanstack/react-table';
import { PiMagnifyingGlassBold, PiTrashDuotone } from 'react-icons/pi';
import ModalButton from '@/app/shared/modal-button-user';
import CreateUser from '../actions/createUser/create-user'; 
import { RolService, Rol } from '@/services/rolService';
import { UserService } from '@/services/userService';
import { useAuth } from '@/contexts/AuthContext';

const statusOptions = [
  {
    value: STATUSES.Active,
    label: 'Activo',
  },
  {
    value: STATUSES.Deactivated,
    label: 'Inactivo',
  },
];

interface TableToolbarProps<T extends Record<string, any>> {
  table: ReactTableType<T>;
}

export default function Filters<TData extends Record<string, any>>({
  table,
}: TableToolbarProps<TData>) {
  const { user } = useAuth();
  const [roleOptions, setRoleOptions] = useState<{ label: string; value: string }[]>([]);
  const [loadingRoles, setLoadingRoles] = useState(true);
  const [errorRoles, setErrorRoles] = useState<string | null>(null);
  const [branchOptions, setBranchOptions] = useState<{ label: string; value: string }[]>([]);
  const [loadingBranches, setLoadingBranches] = useState(true);
  const [errorBranches, setErrorBranches] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const roleName = (user as any)?.role_name;
        const roleId = (user as any)?.role_id;
        const isWarehouseManager = roleName === 'Encargado de bodega' || Number(roleId) === 4;
        if (isWarehouseManager) {
          // do not fetch roles for this role, hide the control
          setRoleOptions([]);
          setLoadingRoles(false);
          return;
        }

        setLoadingRoles(true);
        const roles = await RolService.getAll();
        setRoleOptions(roles.map((role: Rol) => ({ label: role.role_name, value: role.role_name })));
      } catch (e: any) {
        setErrorRoles(e?.message || 'Error cargando roles');
      } finally {
        setLoadingRoles(false);
      }
    })();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const roleName = (user as any)?.role_name;
        const roleId = (user as any)?.role_id;
        const isWarehouseManager = roleName === 'Encargado de bodega' || Number(roleId) === 4;
        if (isWarehouseManager) {
          setBranchOptions([]);
          setLoadingBranches(false);
          return;
        }

        setLoadingBranches(true);
        const branches = await UserService.getOnlyDistricts();
        setBranchOptions(
          branches.map((b: any) => ({ label: b.branch_name ?? String(b.branch_name), value: String(b.branch_name) }))
        );
      } catch (e: any) {
        setErrorBranches(e?.message || 'Error cargando sedes');
      } finally {
        setLoadingBranches(false);
      }
    })();
  }, []);

  if (loadingRoles || loadingBranches) return <div>Cargando filtros...</div>;
  if (errorRoles) return <div>Error: {errorRoles}</div>;
  if (errorBranches) return <div>Error: {errorBranches}</div>;

  const isFiltered =
    table.getState().globalFilter || table.getState().columnFilters.length > 0;

  return (
    <Box className="mb-4 @container">
      <Flex
        gap="3"
        align="center"
        justify="between"
        className="w-full flex-wrap @4xl:flex-nowrap"
      >
        <Flex
          align="center"
          direction="col"
          gap="2"
          className="order-4 @lg:grid @lg:grid-cols-2 @4xl:order-2 @4xl:flex @4xl:flex-row"
        >
          <StatusField
            placeholder="Filtrar por estado"
            options={statusOptions}
            value={table.getColumn('status')?.getFilterValue() ?? ''}
            onChange={(e) => table.getColumn('status')?.setFilterValue(e)}
            getOptionValue={(option) => option.value}
            dropdownClassName="!z-10 h-auto"
            className="@4xl:w-40"
            getOptionDisplayValue={(option) => renderOptionDisplayValue(option.value as string)}
            displayValue={(selected: string) => renderOptionDisplayValue(selected)}
          />
          {/* Hide role filter for 'Encargado de bodega' (role_id 4) */}
          {!( (user as any)?.role_name === 'Encargado de bodega' || Number((user as any)?.role_id) === 4 ) && (
            <StatusField
              placeholder="Filtrar por Rol"
              options={roleOptions}
              value={table.getColumn('role')?.getFilterValue() ?? []}
              onChange={(e) => table.getColumn('role')?.setFilterValue(e)}
              getOptionValue={(option) => option.label}
              dropdownClassName="!z-10"
              optionClassName="h-12"
              className="@4xl:w-40"
            />
          )}
          {!( (user as any)?.role_name === 'Encargado de bodega' || Number((user as any)?.role_id) === 4 ) && (
            <StatusField
              placeholder="Filtrar por Sede"
              options={branchOptions}
              value={table.getColumn('branch_name')?.getFilterValue() ?? ''}
              onChange={(e) => table.getColumn('branch_name')?.setFilterValue(e)}
              getOptionValue={(option) => option.value}
              dropdownClassName="!z-10"
              optionClassName="h-12"
              className="@4xl:w-48"
              getOptionDisplayValue={(option) => option.label}
              displayValue={(selected: number | string) => {
                const found = branchOptions.find((b) => String(b.value) === String(selected));
                return found ? found.label : String(selected ?? '');
              }}
            />
          )}
          {isFiltered && (
            <Button
              size="sm"
              onClick={() => {
                table.resetGlobalFilter();
                table.resetColumnFilters();
              }}
              variant="flat"
              className="h-9 w-full bg-gray-200/70 @lg:col-span-full @4xl:w-auto"
            >
              <PiTrashDuotone className="me-1.5 size-[17px]" /> Limpiar
            </Button>
          )}
        </Flex>
        <Input
          type="search"
          clearable={true}
          placeholder="Buscar usuarios..."
          value={table.getState().globalFilter ?? ''}
          onClear={() => table.setGlobalFilter('')}
          onChange={(e) => table.setGlobalFilter(e.target.value)}
          prefix={<PiMagnifyingGlassBold className="size-4" />}
          className="order-3 h-9 w-full @2xl:order-2 @2xl:ms-auto @2xl:h-auto @2xl:max-w-60 @4xl:order-3"
        />
        <Box className="order-2 ms-4 @2xl:order-3 @2xl:ms-0 @4xl:order-4 @4xl:shrink-0">
          <ModalButton
    label="Agregar Nuevo Usuario"
    view={<CreateUser />}
    size="lg"
    overlayClass="bg-black/50 backdrop-blur-sm"
    customSize={600}
    className="mt-0"
  />
        </Box>
      </Flex>
    </Box>
  );
}

function renderOptionDisplayValue(value: string) {
  switch (value) {
    case STATUSES.Active:
      return (
        <div className="flex items-center">
          <Badge color="success" renderAsDot />
          <Text className="ms-2 font-medium capitalize text-green-dark">Activo</Text>
        </div>
      );
    case STATUSES.Deactivated:
      return (
        <div className="flex items-center">
          <Badge color="danger" renderAsDot />
          <Text className="ms-2 font-medium capitalize text-red-dark">Inactivo</Text>
        </div>
      );
    default:
      return (
        <div className="flex items-center">
          <Badge renderAsDot className="bg-gray" />
          <Text className="ms-2 font-medium capitalize text-gray">{value}</Text>
        </div>
      );
  }
}