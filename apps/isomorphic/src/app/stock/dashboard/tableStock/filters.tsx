'use client';

import { useRef, useState } from 'react';
import { Box, Button, Flex, Text } from 'rizzui';
import type { Table as ReactTableType } from '@tanstack/react-table';
import { PiTrashDuotone } from 'react-icons/pi';
import StatusField from '@core/components/controlled-table/status-field';

import BranchComboBox from '@/components/inputs/BranchComboBox';
import SupplyComboBox from '@/components/inputs/SupplyComboBox';
import type { AverageRow } from '@/services/stockAverageService';
import RequireRole from '@/components/auth/RequireRole';

const Dot = ({ className = '' }: { className?: string }) => (
  <span className={`inline-block size-2.5 rounded-full ${className}`} />
);
const NeutralChip = (label?: string) => (
  <div className="flex items-center whitespace-nowrap">
    <Dot className="bg-gray-400" />
    <Text className="ms-2 font-medium truncate">{label ?? 'Todos'}</Text>
  </div>
);

type LevelCode = '' | 'CRITICO' | 'NORMAL' | 'SOBRE';
const LevelChip = (value: LevelCode) => {
  const map: Record<Exclude<LevelCode, ''>, { dot: string; text: string }> = {
    CRITICO: { dot: 'bg-rose-600',   text: 'Crítico' },
    NORMAL:  { dot: 'bg-emerald-600',text: 'Normal' },
    SOBRE:   { dot: 'bg-blue-600',   text: 'Sobreabastecido' },
  };
  if (!value) return NeutralChip('Todos');
  const t = map[value];
  return (
    <div className="flex items-center whitespace-nowrap">
      <Dot className={t.dot} />
      <Text className="ms-2 font-medium">{t.text}</Text>
    </div>
  );
};
const levelOptions: { value: LevelCode; label: string }[] = [
  { value: '',        label: 'Todos' },
  { value: 'CRITICO', label: 'Crítico' },
  { value: 'NORMAL',  label: 'Normal' },
  { value: 'SOBRE',   label: 'Sobreabastecido' },
];

type Props = {
  table: ReactTableType<AverageRow>;
  onApplyFilters: (f: { branch_id?: number; supply_id?: number }) => void;
};

export default function AverageFilters({ table, onApplyFilters }: Props) {
  const levelVal  = String(table.getColumn('level_code')?.getFilterValue() ?? '') as LevelCode;
  const branchVal = String(table.getColumn('branch_id')?.getFilterValue() ?? '');
  const supplyVal = String(table.getColumn('supply_id')?.getFilterValue() ?? '');

  const [resetBranches, setResetBranches] = useState(0);
  const [resetSupplies, setResetSupplies] = useState(0);
  const lastPayloadRef = useRef<string>('');

  const isFiltered = table.getState().columnFilters.length > 0;

  function applyNow(next?: Partial<{ level_code: string; branch_id: string; supply_id: string }>) {
    const _lvl    = (next?.level_code ?? levelVal) as LevelCode;
    const _branch = (next?.branch_id ?? branchVal) as string;
    const _supply = (next?.supply_id ?? supplyVal) as string;

    if (next?.level_code !== undefined) table.getColumn('level_code')?.setFilterValue(_lvl);
    if (next?.branch_id !== undefined)  table.getColumn('branch_id')?.setFilterValue(_branch);
    if (next?.supply_id !== undefined)  table.getColumn('supply_id')?.setFilterValue(_supply);

    const payload = {
      branch_id: _branch ? Number(_branch) : undefined,
      supply_id: _supply ? Number(_supply) : undefined,
    };
    const s = JSON.stringify(payload);
    if (s !== lastPayloadRef.current) {
      lastPayloadRef.current = s;
      onApplyFilters(payload);
    }
  }

  const clearAll = () => {
    table.resetColumnFilters();
    lastPayloadRef.current = '';
    onApplyFilters({});
    setResetBranches(n => n + 1);
    setResetSupplies(n => n + 1);
  };

  return (
    <Box className="mb-4 rounded-lg border border-gray-200/80 bg-white p-5 shadow-sm @container">
      <Flex className="w-full items-center justify-end mb-3">
        {isFiltered && (
          <Button
            size="sm"
            onClick={clearAll}
            variant="flat"
            className="h-9 bg-gray-200/70 hover:bg-gray-300"
          >
            <PiTrashDuotone className="me-1.5 size-[17px]" /> Limpiar
          </Button>
        )}
      </Flex>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-8 gap-y-6">
        <div className="flex flex-col gap-1">
          <Text className="text-sm font-medium text-gray-700">Nivel</Text>
          <div className="max-w-[11rem]">
            <StatusField
              placeholder="Nivel"
              options={levelOptions}
              value={levelVal}
              onChange={(e) => {
                const next = (typeof e === 'object' && e !== null
                  ? String((e as any).value)
                  : String(e ?? '')) as LevelCode;
                applyNow({ level_code: next });
              }}
              getOptionValue={(o) => o.value}
              className="w-full [&>*]:h-9 [&_button]:h-9 [&_[data-slot='trigger']]:h-9"
              dropdownClassName="!z-50 !left-0 !w-full !min-w-0 !max-w-none !p-0 [&_[role='option']]:!py-1 [&_[role='option']]:!px-2 [&_[role='option']]:text-[13px]"
              getOptionDisplayValue={(o) => LevelChip(o.value as LevelCode)}
              displayValue={(selected: string) => LevelChip(selected as LevelCode)}
            />
          </div>
          <Text className="text-xs text-gray-500 mt-1">Crítico / Normal / Sobreabastecido.</Text>
        </div>

        <div className="flex flex-col gap-1">
          <Text className="text-sm font-medium text-gray-700">Insumo</Text>
          <SupplyComboBox
            value={supplyVal ? Number(supplyVal) : ''}
            onChange={(nextId) => {
              const next = nextId ? String(nextId) : '';
              applyNow({ supply_id: next });
            }}
            placeholder="Buscar por código o nombre…"
            activos
            className="w-full"
            inputClassName="h-9 w-full"
            dropdownClassName="min-w-[26rem] max-w-[40rem]" 
            limit={25}
            resetTrigger={resetSupplies}
          />
          <Text className="text-xs text-gray-500 mt-1">Filtra por código/nombre de insumo.</Text>
        </div>

        <RequireRole forbiddenRoles={['Auxiliar de bodega','Encargado de bodega']} fallback={true}>
          <div className="flex flex-col gap-1">
            <Text className="text-sm font-medium text-gray-700">Sede</Text>
            <BranchComboBox
              value={branchVal ? Number(branchVal) : ''}
              onChange={(nextId) => {
                const next = nextId ? String(nextId) : '';
                applyNow({ branch_id: next });
              }}
              placeholder="Nombre de la sede…"
              activos
              className="w-full"
              inputClassName="h-9 w-full"
              dropdownClassName="min-w-[26rem] max-w-[40rem]" 
              limit={25}
              resetTrigger={resetBranches}
            />
            <Text className="text-xs text-gray-500 mt-1">Selecciona la sede de referencia.</Text>
          </div>
        </RequireRole>
      </div>
    </Box>
  );
}
