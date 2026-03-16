'use client';

import { useMemo, useRef, useState } from 'react';
import { Box, Button, Text } from 'rizzui';
import type { Table as ReactTableType } from '@tanstack/react-table';
import StatusField from '@core/components/controlled-table/status-field';
import { PiTrashDuotone, PiPlusBold } from 'react-icons/pi';

import SupplyComboBox from '@/components/inputs/SupplyComboBox';
import BranchComboBox from '@/components/inputs/BranchComboBox';
import BranchTypeComboBox from '@/components/inputs/BranchTypeComboBox';
import type { DemandAverage } from '@/services/demandAverageService';

type Props = { table: ReactTableType<DemandAverage>; onOpenCreate: () => void };

const Dot = ({ className = '' }: { className?: string }) => <span className={`inline-block rounded-full ${className}`} />;
const StatusChip = (val?: string, compact = false) => (
  <div className={compact ? 'flex items-center gap-1.5' : 'flex items-center whitespace-nowrap'}>
    <Dot className={`${compact ? 'size-2' : 'size-2.5'} ${val === '1' ? 'bg-green-600' : val === '0' ? 'bg-rose-600' : 'bg-gray-400'}`} />
    <Text className={compact ? 'text-[13px] font-medium' : 'ms-2 font-medium'}>
      {val === '1' ? 'Activo' : val === '0' ? 'Inactivo' : 'Todos'}
    </Text>
  </div>
);

const ddStatus = [
  '!z-50',
  '!left-0 !w-full !min-w-0 !max-w-[12rem]',
  '!p-0',
  '[&>*]:!p-0',
  '[&_[data-slot="content"]]:!p-0',
  '[&_[data-slot="viewport"]]:!p-0',
  '[&_[role="option"]]:!py-1',
  '[&_[role="option"]]:!px-2',
  '[&_[role="option"]]:text-[13px]',
].join(' ');

export default function Filters({ table, onOpenCreate }: Props) {
  const statusVal = String(table.getColumn('status')?.getFilterValue() ?? '');
  const supplyIdVal = String(table.getColumn('supply_id')?.getFilterValue() ?? '');
  const branchTypeIdVal = String(table.getColumn('branch_type_id')?.getFilterValue() ?? '');
  const branchIdVal = String(table.getColumn('branch_id')?.getFilterValue() ?? '');
  const monthVal = String(table.getColumn('month')?.getFilterValue() ?? '');

  const isFiltered = Boolean(statusVal || supplyIdVal || branchTypeIdVal || branchIdVal || monthVal);

  const [resetSupply, setResetSupply] = useState(0);
  const [resetBranchType, setResetBranchType] = useState(0);
  const [resetBranch, setResetBranch] = useState(0);
  const [resetPeriod, setResetPeriod] = useState(0);

  const lastPayloadRef = useRef<string>('');
  const notifyIfChanged = () => {
    const s = JSON.stringify({
      active: statusVal === '' ? undefined : statusVal === '1',
      supply_id: supplyIdVal ? Number(supplyIdVal) : undefined,
      branch_type_id: branchTypeIdVal ? Number(branchTypeIdVal) : undefined,
      branch_id: branchIdVal ? Number(branchIdVal) : undefined,
      month: monthVal || undefined,
    });
    if (s !== lastPayloadRef.current) lastPayloadRef.current = s;
  };

  const onChangeStatus = (e: unknown) => {
    const next = typeof e === 'object' && e !== null ? String((e as any).value) : String(e ?? '');
    table.getColumn('status')?.setFilterValue(next); notifyIfChanged();
  };
  const onChangeSupply = (nextId: number | '') => { table.getColumn('supply_id')?.setFilterValue(nextId ? String(nextId) : ''); notifyIfChanged(); };
  const onChangeBranchType = (nextId: number | '') => {
    table.getColumn('branch_type_id')?.setFilterValue(nextId ? String(nextId) : '');
    table.getColumn('branch_id')?.setFilterValue('');
    setResetBranch(n => n + 1);
    notifyIfChanged();
  };
  const onChangeBranch = (nextId: number | '') => { table.getColumn('branch_id')?.setFilterValue(nextId ? String(nextId) : ''); notifyIfChanged(); };
  const onChangeMonth = (next: string) => {
    table.getColumn('month')?.setFilterValue(next);
    notifyIfChanged();
  };

  const clearAll = () => {
    table.getColumn('status')?.setFilterValue('');
    table.getColumn('supply_id')?.setFilterValue('');
    table.getColumn('branch_type_id')?.setFilterValue('');
    table.getColumn('branch_id')?.setFilterValue('');
    table.getColumn('month')?.setFilterValue('');
    setResetSupply(n => n + 1); setResetBranchType(n => n + 1); setResetBranch(n => n + 1);
    setResetPeriod(n => n + 1);
    lastPayloadRef.current = '';
  };

  const label = 'block text-sm font-medium text-gray-700';
  const help = 'mt-0.5 text-xs text-gray-500';

  const monthOptions = useMemo(() => {
    const rows = table.getRowModel().rows;
    const unique = new Map<string, string>();

    rows.forEach((row) => {
      const raw = row.original.month;
      if (!raw) return;
      const plainDate = /^\d{4}-\d{2}-\d{2}$/.test(raw)
        ? new Date(`${raw}T00:00:00`)
        : new Date(raw);
      if (Number.isNaN(plainDate.getTime())) return;

      const year = plainDate.getFullYear();
      const month = String(plainDate.getMonth() + 1).padStart(2, '0');
      const value = `${year}-${month}`;
      if (unique.has(value)) return;

      const formatter = new Intl.DateTimeFormat('es-ES', {
        month: 'long',
        year: 'numeric',
      });
      const label = formatter.format(plainDate);
      const display = label.charAt(0).toUpperCase() + label.slice(1);
      unique.set(value, display);
    });

    const options = Array.from(unique.entries())
      .map(([value, label]) => ({ value, label }))
      .sort((a, b) => (a.value < b.value ? 1 : a.value > b.value ? -1 : 0));

    return [{ value: '', label: 'Todos' }, ...options];
  }, [table]);

  return (
    <div className="w-full">
      {/* Título + botón en la misma línea que el contenedor padre */}
      <div className="mb-3 flex items-center justify-end">
        <Button onClick={onOpenCreate} className="h-9 px-4">
          <PiPlusBold className="mr-1.5" /> Nuevo promedio
        </Button>
      </div>

      <Box className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm @container">
        <div
          className="
            grid grid-cols-1 gap-5
            md:grid-cols-2
            xl:grid-cols-4
            xl:[grid-template-columns:12rem_16rem_minmax(18rem,1fr)_18rem]
          "
        >
          {/* Estado */}
          <div className="flex flex-col gap-1">
            <label className={label}>Estado</label>
            <div className="max-w-[12rem]">
              <StatusField
                placeholder="Estado"
                options={[{ value: '', label: 'Todos' }, { value: '1', label: 'Activo' }, { value: '0', label: 'Inactivo' }]}
                value={statusVal}
                onChange={onChangeStatus}
                getOptionValue={(o) => o.value}
                className="w-full [&>*]:h-9 [&_button]:h-9 [&_[data-slot='trigger']]:h-9"
                dropdownClassName={ddStatus}
                getOptionDisplayValue={(o) => StatusChip(String(o.value), true)}
                displayValue={(selected: string) => StatusChip(selected, true)}
              />
            </div>
            <p className={help}>Activos / inactivos.</p>
          </div>

          {/* Tipo de sede */}
          <div className="flex flex-col gap-1">
            <label className={label}>Tipo de sede</label>
            <div className="max-w-[16rem]">
              <BranchTypeComboBox
                key={resetBranchType}
                value={branchTypeIdVal ? Number(branchTypeIdVal) : ''}
                onChange={onChangeBranchType}
                placeholder="Todos los tipos"
                className="w-full"
                dropdownClassName="!z-50 min-w-[14rem] max-w-[18rem]"
                showAllOption
                onlyActive
              />
            </div>
            <p className={help}>Ej. Distrito, Clínica, etc.</p>
          </div>

          {/* Sede (flexible) */}
          <div className="flex flex-col gap-1">
            <label className={label}>Sede</label>
            <div className="max-w-[40rem]">
              <BranchComboBox
                key={resetBranch}
                value={branchIdVal ? Number(branchIdVal) : ''}
                onChange={onChangeBranch}
                placeholder="Nombre de la sede…"
                activos
                branchTypeFilter={branchTypeIdVal ? Number(branchTypeIdVal) : undefined}
                className="w-full"
                inputClassName="h-9 w-full"
                dropdownClassName="min-w-[22rem] max-w-[34rem]"
                limit={25}
                resetTrigger={resetBranch as any}
              />
            </div>
            <p className={help}>Busca por nombre.</p>
          </div>

          {/* Periodo */}
          <div className="flex flex-col gap-1">
            <label className={label}>Periodo</label>
            <div className="max-w-[16rem]">
              <select
                key={resetPeriod}
                value={monthVal}
                onChange={(e) => onChangeMonth(e.target.value)}
                className="h-9 w-full rounded-md border border-gray-300 px-3 text-sm"
              >
                {monthOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <p className={help}>Filtra por mes y año.</p>
          </div>

          {/* Insumo */}
          <div className="flex flex-col gap-1">
            <label className={label}>Insumo</label>
            <div className="max-w-[18rem]">
              <SupplyComboBox
                key={resetSupply}
                value={supplyIdVal ? Number(supplyIdVal) : ''}
                onChange={onChangeSupply}
                placeholder="Código o nombre…"
                activos
                className="w-full"
                inputClassName="h-9 w-full"
                dropdownClassName="min-w-[22rem] max-w-[30rem]"
                limit={25}
                resetTrigger={resetSupply}
              />
            </div>
            <p className={help}>Código o nombre del insumo.</p>
          </div>
        </div>

        {isFiltered && (
          <div className="mt-4 flex justify-end">
            <Button size="sm" variant="outline" className="h-9 border-gray-300 text-gray-700 hover:bg-gray-100" onClick={clearAll}>
              <PiTrashDuotone className="mr-1.5" /> Limpiar filtros
            </Button>
          </div>
        )}
      </Box>
    </div>
  );
}
