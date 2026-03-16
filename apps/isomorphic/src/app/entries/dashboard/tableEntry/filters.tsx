'use client';

import { useEffect, useRef, useState } from 'react';
import { Box, Button, Text, Input } from 'rizzui';
import type { Table as ReactTableType } from '@tanstack/react-table';
import StatusField from '@core/components/controlled-table/status-field';
import { PiTrashDuotone } from 'react-icons/pi';

import type { Entry } from '@/services/entryService';
import BranchComboBox from '@/components/inputs/BranchComboBox';
import BranchTypeComboBox from '@/components/inputs/BranchTypeComboBox';
import { useAuth } from '@/contexts/AuthContext';

type Props = {
  table: ReactTableType<Entry>;
  onApplyFilters?: (f: {
    active?: boolean;
    branch_type_id?: number;
    branch_id?: number;
    start_date?: string;
    end_date?: string;
  }) => void;
};

const Dot = ({ className = '' }: { className?: string }) => (
  <span className={`inline-block size-2.5 rounded-full ${className}`} />
);
const StatusChip = (val?: string) => (
  <div className="flex items-center whitespace-nowrap">
    <Dot className={val === '1' ? 'bg-green-600' : val === '0' ? 'bg-rose-600' : 'bg-gray-400'} />
    <Text className="ms-2 font-medium">
      {val === '1' ? 'Activo' : val === '0' ? 'Anulado' : 'Todos'}
    </Text>
  </div>
);

export default function EntryFilters({ table, onApplyFilters }: Props) {
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [resetBranchType, setResetBranchType] = useState(0);
  const [resetBranch, setResetBranch] = useState(0);

  const { user } = useAuth();
  const roleName = typeof (user as any)?.role_name === 'string' ? (user as any).role_name : '';
  const hideBranchFilters = roleName.toLowerCase() === 'auxiliar de bodega';

  const lastPayloadRef = useRef<string>('');

  const statusVal = String(table.getColumn('status')?.getFilterValue() ?? '');
  const branchVal = String(table.getColumn('branch_id')?.getFilterValue() ?? '');
  const branchTypeVal = String(table.getColumn('branch_type_id')?.getFilterValue() ?? '');

  const isFiltered = table.getState().columnFilters.length > 0 || !!start || !!end;

  useEffect(() => {
    const range = start || end ? { start: start || undefined, end: end || undefined } : undefined;
    table.getColumn('entry_date')?.setFilterValue(range);
  }, [start, end, table]);

  function applyNow(next?: Partial<{ status: string; branch_id: string; branch_type_id: string; start: string; end: string }>) {
    const _status = (next?.status ?? statusVal) as string;
    const _branchType = (next?.branch_type_id ?? branchTypeVal) as string;
    const _branch = (next?.branch_id ?? branchVal) as string;
    const _start = next?.start ?? start;
    const _end = next?.end ?? end;

    table.getColumn('status')?.setFilterValue(_status);
    table.getColumn('branch_type_id')?.setFilterValue(_branchType);
    table.getColumn('branch_id')?.setFilterValue(_branch);

    const payload = {
      active: _status === '' ? undefined : _status === '1',
      branch_type_id: _branchType ? Number(_branchType) : undefined,
      branch_id: _branch ? Number(_branch) : undefined,
      start_date: _start || undefined,
      end_date: _end || undefined,
    };

    const s = JSON.stringify(payload);
    if (s !== lastPayloadRef.current) {
      lastPayloadRef.current = s;
      onApplyFilters?.(payload);
    }
  }

  const onStatusChange = (e: unknown) => {
    const next = typeof e === 'object' && e !== null ? String((e as any).value) : String(e ?? '');
    applyNow({ status: next });
  };
  const onBranchTypeChange = (nextId?: number | '' | null) => {
    const id = nextId == null || nextId === '' ? '' : String(nextId);
    table.getColumn('branch_id')?.setFilterValue('');
    setResetBranch((n) => n + 1);
    applyNow({ branch_type_id: id, branch_id: '' });
  };
  const onBranchChange = (nextId?: number | '' | null) => {
    const id = nextId == null || nextId === '' ? '' : String(nextId);
    applyNow({ branch_id: id });
  };
  const onStartChange = (v: string) => { setStart(v); applyNow({ start: v }); };
  const onEndChange = (v: string) => { setEnd(v); applyNow({ end: v }); };

  const clearAll = () => {
    table.resetColumnFilters();
    setStart(''); setEnd('');
    setResetBranchType((n) => n + 1);
    setResetBranch((n) => n + 1);
    lastPayloadRef.current = '';
    applyNow({ status: '', branch_type_id: '', branch_id: '', start: '', end: '' });
  };

  const label = 'block text-sm font-medium text-gray-700';
  const help = 'mt-1 text-xs text-gray-500';
  const controlH = 'h-10';

  useEffect(() => {
    if (!hideBranchFilters) return;
    if (branchTypeVal === '' && branchVal === '') return;
    table.getColumn('branch_type_id')?.setFilterValue('');
    table.getColumn('branch_id')?.setFilterValue('');
    setResetBranchType((n) => n + 1);
    setResetBranch((n) => n + 1);
    applyNow({ branch_type_id: '', branch_id: '' });
  }, [hideBranchFilters, branchTypeVal, branchVal]);

  return (
    <Box className="mb-5 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      {/* XL: fila1 => 3+3+6, fila2 => 4+4+4 */}
      <div className="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2 xl:grid-cols-12">
        {/* Estado (3/12) */}
        <div className="xl:col-span-3 flex flex-col">
          <label className={label}>Estado</label>
          <StatusField
            placeholder="Estado"
            options={[{ value: '', label: 'Todos' }, { value: '1', label: 'Activo' }, { value: '0', label: 'Anulado' }]}
            value={statusVal}
            onChange={onStatusChange}
            getOptionValue={(o: any) => o.value}
            className={`w-full [&>*]:${controlH} [&_button]:${controlH} [&_[data-slot='trigger']]:${controlH}`}
            dropdownClassName="!z-50 !left-0 !w-full !min-w-0 !p-0
                               [&>*]:!p-0 [&_[data-slot='content']]:!p-0 [&_[data-slot='viewport']]:!p-0
                               [&_[role='option']]:!py-1 [&_[role='option']]:!px-2 [&_[role='option']]:text-[13px]"
            getOptionDisplayValue={(o: any) => (
              <div className="flex items-center gap-1.5">
                <Dot className={String(o.value) === '1' ? 'bg-green-600' : String(o.value) === '0' ? 'bg-rose-600' : 'bg-gray-400'} />
                <Text className="text-[13px] font-medium">
                  {String(o.value) === '1' ? 'Activo' : String(o.value) === '0' ? 'Anulado' : 'Todos'}
                </Text>
              </div>
            )}
            displayValue={(selected: string) => StatusChip(selected)}
          />
          <p className={help}>Activos / anulados.</p>
        </div>

        {!hideBranchFilters && (
          <>
            {/* Tipo de sede (3/12) */}
            <div className="xl:col-span-3 flex flex-col">
              <label className={label}>Tipo de sede</label>
              <BranchTypeComboBox
                key={resetBranchType}
                value={branchTypeVal ? Number(branchTypeVal) : ''}
                onChange={(id) => onBranchTypeChange(id ?? '')}
                placeholder="Todos los tipos"
                className="w-full"
                dropdownClassName="!z-50"
                showAllOption
                onlyActive
              />
              <p className={help}>Ej. Distrito, Clínica, etc.</p>
            </div>

            {/* Sede (6/12) — más corto que antes */}
            <div className="md:col-span-2 xl:col-span-6 flex flex-col">
              <label className={label}>Sede</label>
              <BranchComboBox
                key={resetBranch}
                value={branchVal ? Number(branchVal) : ''}
                onChange={(id) => onBranchChange(id ?? '')}
                placeholder="Nombre de la sede…"
                activos
                branchTypeFilter={branchTypeVal ? Number(branchTypeVal) : undefined}
                className="w-full"
                inputClassName={`${controlH} w-full`}
                dropdownClassName="min-w-[22rem] max-w-[40rem]"
                limit={25}
                resetTrigger={resetBranch}
              />
              <p className={help}>Busca por nombre.</p>
            </div>
          </>
        )}

        {/* Desde (4/12) — más ancho */}
        <div className="xl:col-span-4 flex flex-col">
          <label className={label}>Desde</label>
          <Input
            aria-label="Fecha desde"
            type="date"
            value={start}
            onChange={(e) => onStartChange(e.target.value)}
            className={`${controlH} w-full`}
          />
          <p className={help}>Inicio del rango.</p>
        </div>

        {/* Hasta (4/12) — más ancho */}
        <div className="xl:col-span-4 flex flex-col">
          <label className={label}>Hasta</label>
          <Input
            aria-label="Fecha hasta"
            type="date"
            value={end}
            onChange={(e) => onEndChange(e.target.value)}
            className={`${controlH} w-full`}
          />
          <p className={help}>Fin del rango.</p>
        </div>

        {/* Botón (4/12) */}
        <div className="xl:col-span-4 flex items-end justify-end">
          {isFiltered && (
            <Button
              size="md"
              onClick={clearAll}
              variant="outline"
              className="h-10 px-4 border-gray-300 text-gray-700 hover:bg-gray-100"
              title="Limpiar filtros"
            >
              <PiTrashDuotone className="mr-1.5 size-[18px]" /> Limpiar filtros
            </Button>
          )}
        </div>
      </div>
    </Box>
  );
}
