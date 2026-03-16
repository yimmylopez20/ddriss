'use client';

import { useRef, useState } from 'react';
import { Box, Button, Flex, Text } from 'rizzui';
import { PiTrashDuotone } from 'react-icons/pi';
import type { Table as ReactTableType } from '@tanstack/react-table';

import UserComboBox from '@/components/inputs/UserComboBox';
import BranchComboBox from '@/components/inputs/BranchComboBox';

type Props<T extends Record<string, any>> = {
  table: ReactTableType<T>;
  onApplyFilters: (f: { username?: string; branch_name?: string }) => void;
  branchId?: number; 
  roleId?: number;   
};

export default function LogsFilters<TData extends Record<string, any>>({
  table,
  onApplyFilters,
  branchId,
  roleId,
}: Props<TData>) {
  const [userId, setUserId] = useState<number | ''>('');
  const [branchSelId, setBranchSelId] = useState<number | ''>('');

  const [resetUser, setResetUser] = useState(0);
  const [resetBranch, setResetBranch] = useState(0);

  const lastPayloadRef = useRef<string>('');

  const usernameVal = String(table.getColumn('username')?.getFilterValue() ?? '');
  const branchVal = String(table.getColumn('branch_name')?.getFilterValue() ?? '');
  const isFiltered = !!usernameVal || !!branchVal;

  function push(username?: string, branch_name?: string) {
    const u = username ?? (usernameVal || undefined);
    const b = branch_name ?? (branchVal || undefined);

    table.getColumn('username')?.setFilterValue(u ?? '');
    table.getColumn('branch_name')?.setFilterValue(b ?? '');

    const payload = { username: u, branch_name: b };
    const s = JSON.stringify(payload);
    if (s !== lastPayloadRef.current) {
      lastPayloadRef.current = s;
      onApplyFilters(payload);
    }
  }

  async function onUserChange(nextId: number | '') {
    setUserId(nextId);
    if (!nextId) {
      push(''); 
      return;
    }
    try {
      const u = await (await import('@/services/userService')).UserService.getById(Number(nextId));
      const username = String((u as any)?.username ?? '');
      push(username, undefined);
    } catch {
      push('');
    }
  }

  async function onBranchChange(nextId: number | '') {
    setBranchSelId(nextId);
    if (!nextId) {
      push(undefined, ''); 
      return;
    }
    try {
      const b = await (await import('@/services/branchService')).BranchService.getById(Number(nextId));
      const name = String((b as any)?.branch_name ?? '');
      push(undefined, name);
    } catch {
      push(undefined, '');
    }
  }

  function clearAll() {
    table.getColumn('username')?.setFilterValue('');
    table.getColumn('branch_name')?.setFilterValue('');

    setUserId('');
    setBranchSelId('');

    lastPayloadRef.current = '';
    onApplyFilters({});

    setResetUser((n) => n + 1);
    setResetBranch((n) => n + 1);
  }

  const labelCls = 'text-[13px] font-medium text-gray-600';
  const helpCls = 'mt-1 text-xs text-gray-500';

  return (
    <Box className="mb-4 rounded-lg border border-gray-200/80 bg-white p-4 @container">
      <Flex gap="6" className="w-full flex-wrap items-end @xl:flex-nowrap">
        {/* Usuario */}
        <div className="flex min-w-[18rem] flex-1 flex-col gap-1">
          <Text className={labelCls}>Usuario</Text>
          <UserComboBox
            key={resetUser}
            value={userId}
            onChange={onUserChange}
            placeholder="Nombre de usuario"
            activos="true"
            branchId={branchId}
            roleId={roleId}
            className="w-full"
            inputClassName="h-9"
            dropdownClassName="min-w-[20rem] max-w-[36rem]"
            limit={25}
            resetTrigger={resetUser}
          />
          <p className={helpCls}>
            Busca por <span className="font-mono">username</span> o por nombre completo.
          </p>
        </div>

        {/* Sede */}
        <div className="flex min-w-[18rem] flex-1 flex-col gap-1">
          <Text className={labelCls}>Sede</Text>
          <BranchComboBox
            key={resetBranch}
            value={branchSelId}
            onChange={onBranchChange}
            placeholder="Nombre de la sede…"
            activos={true}
            className="w-full"
            inputClassName="h-9"
            dropdownClassName="min-w-[20rem] max-w-[36rem]"
            limit={25}
            resetTrigger={resetBranch as any}
          />
          <p className={helpCls}>Filtra la bitácora por la sede del usuario.</p>
        </div>

        {/* Limpiar */}
        {isFiltered && (
          <div className="ml-auto">
            <Button
              size="sm"
              onClick={clearAll}
              variant="flat"
              className="h-9 bg-gray-200/70"
            >
              <PiTrashDuotone className="me-1.5 size-[17px]" />
              Limpiar
            </Button>
          </div>
        )}
      </Flex>
    </Box>
  );
}
