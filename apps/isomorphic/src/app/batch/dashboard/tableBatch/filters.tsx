'use client';

import { useRef, useState } from 'react';
import { Box, Button, Text, Input } from 'rizzui';
import type { Table as ReactTableType } from '@tanstack/react-table';
import StatusField from '@core/components/controlled-table/status-field';
import { PiTrashDuotone } from 'react-icons/pi';

import type { Batch } from '@/services/batchService';
import SupplyComboBox from '@/components/inputs/SupplyComboBox';
import BranchComboBox from '@/components/inputs/BranchComboBox';
import BatchComboBox from '@/components/inputs/BatchComboBox';
import RequireRole from '@/components/auth/RequireRole';

type Props = {
  table: ReactTableType<Batch>;
  onApplyFilters: (f: {
    active?: boolean;
    branch_id?: number;
    supply_id?: number;
    batch_code?: string;
    expiration_start_date?: string;
    expiration_end_date?: string;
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
      {val === '1' ? 'Activo' : val === '0' ? 'Inactivo' : 'Todos'}
    </Text>
  </div>
);

export default function BatchFilters({ table, onApplyFilters }: Props) {
  const [expStart, setExpStart] = useState('');
  const [expEnd, setExpEnd] = useState('');
  const [entryStart, setEntryStart] = useState('');
  const [entryEnd, setEntryEnd] = useState('');

  const [resetSupplies, setResetSupplies] = useState(0);
  const [resetBranches, setResetBranches] = useState(0);
  const [resetBatches, setResetBatches] = useState(0);

  const lastPayloadRef = useRef<string>('');

  const statusVal = String(table.getColumn('status')?.getFilterValue() ?? '');
  const branchVal = String(table.getColumn('branch_id')?.getFilterValue() ?? '');
  const supplyVal = String(table.getColumn('supply_id')?.getFilterValue() ?? '');
  const batchVal = String(table.getColumn('batch_code')?.getFilterValue() ?? '');

  const isFiltered =
    table.getState().columnFilters.length > 0 ||
    !!expStart ||
    !!expEnd ||
    !!entryStart ||
    !!entryEnd;

  const SEND_TIME_SUFFIX = false;
  const normalizeDateBase = (d: string) => (d ? d.split('T')[0].split(' ')[0] : '');
  const toStartParam = (d: string) => {
    const base = normalizeDateBase(d);
    return !base ? '' : SEND_TIME_SUFFIX ? `${base}T00:00:00` : base;
  };
  const toEndParam = (d: string) => {
    const base = normalizeDateBase(d);
    return !base ? '' : SEND_TIME_SUFFIX ? `${base}T23:59:59` : base;
  };
  function rangeFix(start: string, end: string) {
    let s = start?.trim() || '';
    let e = end?.trim() || '';
    if (s && e && s > e) [s, e] = [e, s];
    return { s, e };
  }

  function applyNow(
    next?: Partial<{
      status: string;
      branch_id: string;
      supply_id: string;
      batch_code: string;
      expStart: string;
      expEnd: string;
      entryStart: string;
      entryEnd: string;
    }>
  ) {
    const _status = (next?.status ?? statusVal) as string;
    const _branch = (next?.branch_id ?? branchVal) as string;
    const _supply = (next?.supply_id ?? supplyVal) as string;
    const _batch = (next?.batch_code ?? batchVal) as string;

    const _exp = rangeFix(next?.expStart ?? expStart, next?.expEnd ?? expEnd);
    const _ent = rangeFix(next?.entryStart ?? entryStart, next?.entryEnd ?? entryEnd);

    const payload = {
      active: _status === '' ? undefined : _status === '1',
      branch_id: _branch ? Number(_branch) : undefined,
      supply_id: _supply ? Number(_supply) : undefined,
      batch_code: _batch || undefined,
      expiration_start_date: _exp.s ? toStartParam(_exp.s) : undefined,
      expiration_end_date: _exp.e ? toEndParam(_exp.e) : undefined,
      start_date: _ent.s ? toStartParam(_ent.s) : undefined,
      end_date: _ent.e ? toEndParam(_ent.e) : undefined,
    };

    const str = JSON.stringify(payload);
    if (str !== lastPayloadRef.current) {
      lastPayloadRef.current = str;
      onApplyFilters(payload);
    }
  }

  const onStatusChange = (e: unknown) => {
    const next = typeof e === 'object' && e !== null ? String((e as any).value) : String(e ?? '');
    table.getColumn('status')?.setFilterValue(next);
    applyNow({ status: next });
  };

  const onStartDateChange = (v: string) => {
    setExpStart(v);
    applyNow({ expStart: v });
  };
  const onEndDateChange = (v: string) => {
    setExpEnd(v);
    applyNow({ expEnd: v });
  };
  const onEntryStartChange = (v: string) => {
    setEntryStart(v);
    applyNow({ entryStart: v });
  };
  const onEntryEndChange = (v: string) => {
    setEntryEnd(v);
    applyNow({ entryEnd: v });
  };

  const clearAll = () => {
    table.resetColumnFilters();
    setExpStart('');
    setExpEnd('');
    setEntryStart('');
    setEntryEnd('');
    lastPayloadRef.current = '';
    applyNow({
      status: '',
      branch_id: '',
      supply_id: '',
      batch_code: '',
      expStart: '',
      expEnd: '',
      entryStart: '',
      entryEnd: '',
    });
    setResetSupplies((n) => n + 1);
    setResetBranches((n) => n + 1);
    setResetBatches((n) => n + 1);
  };

  const labelCls = 'text-[13px] font-medium text-gray-600';
  const ddCls = 'min-w-[26rem] max-w-[40rem]';

  return (
    <Box className="mb-4 rounded-lg border border-gray-200/80 bg-white p-4 @container">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-x-6 gap-y-6">
        <div className="md:col-span-4 grid grid-cols-1 gap-4 items-start">
          {/* Estado */}
          <div className="flex flex-col gap-1">
            <label className="block mb-1 text-sm font-medium text-gray-700">Estado</label>
            <StatusField
              placeholder="Estado"
              options={[
                { value: '1', label: 'Activo' },
                { value: '0', label: 'Inactivo' },
              ]}
              value={statusVal}
              onChange={onStatusChange}
              getOptionValue={(o) => o.value}
              className="w-80 [&>*]:h-9 [&_button]:h-9"
              dropdownClassName={`!z-50 max-h-28 w-36 min-w-0 p-1 overflow-auto
                [&_*]:text-sm
                [&_li]:py-1 [&_li]:h-8
                [&_button]:h-8
                ${ddCls}`}
              getOptionDisplayValue={(o) => StatusChip(String(o.value))}
              displayValue={(selected: string) => StatusChip(selected)}
            />
          </div>

          {/* Código de lote */}
          <div className="flex flex-col gap-1">
            <label className="block mb-1 text-sm font-medium text-gray-700">Código de lote</label>
            <BatchComboBox
              value={batchVal}
              onChange={(nextCode) => {
                const next = nextCode ? String(nextCode) : '';
                table.getColumn('batch_code')?.setFilterValue(next);
                applyNow({ batch_code: next });
              }}
              placeholder="Código de lote…"
              active={true}
              branchId={branchVal ? Number(branchVal) : undefined}
              supplyId={supplyVal ? Number(supplyVal) : undefined}
              className="w-full"
              inputClassName="h-9 w-full"
              dropdownClassName={ddCls}
              limit={25}
              resetTrigger={resetBatches}
            />
          </div>

          {/* Insumo */}
          <div className="flex flex-col gap-1">
            <label className="block mb-1 text-sm font-medium text-gray-700">Insumo</label>
            <SupplyComboBox
              value={supplyVal ? Number(supplyVal) : ''}
              onChange={(nextId) => {
                const next = nextId ? String(nextId) : '';
                table.getColumn('supply_id')?.setFilterValue(next);
                // si cambia insumo, limpiamos lote
                table.getColumn('batch_code')?.setFilterValue('');
                setResetBatches((n) => n + 1);
                applyNow({ supply_id: next, batch_code: '' });
              }}
              placeholder="Código o nombre…"
              activos={true}
              className="w-full"
              inputClassName="h-9 w-full"
              dropdownClassName={ddCls}
              limit={25}
              resetTrigger={resetSupplies}
            />
          </div>

          {/* Sede */}
          <RequireRole forbiddenRoles={['Auxiliar de bodega', 'Encargado de bodega']} fallback={true}>
            <div className="flex flex-col gap-1">
              <label className="block mb-1 text-sm font-medium text-gray-700">Sede</label>
              <BranchComboBox
                value={branchVal ? Number(branchVal) : ''}
                onChange={(nextId) => {
                  const next = nextId ? String(nextId) : '';
                  table.getColumn('branch_id')?.setFilterValue(next);
                  // cambiar sede limpia lote
                  table.getColumn('batch_code')?.setFilterValue('');
                  setResetBatches((n) => n + 1);
                  applyNow({ branch_id: next, batch_code: '' });
                }}
                placeholder="Nombre de la sede…"
                activos={true}
                className="w-full"
                inputClassName="h-9 w-full"
                dropdownClassName={ddCls}
                limit={25}
                resetTrigger={resetBranches}
              />
            </div>
          </RequireRole>
        </div>

        {/* Columna derecha */}
        <div className="md:col-span-8 grid grid-cols-1 gap-6">
          {/* Rango vencimiento */}
          <div className="flex flex-col gap-2">
            <Text className={labelCls}>Rango de fechas de vencimiento</Text>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
              <div>
                <label className="block mb-1 text-sm font-medium text-gray-700">Desde</label>
                <Input
                  type="date"
                  value={expStart}
                  onChange={(e) => onStartDateChange(e.target.value)}
                  className="h-9 w-full"
                />
              </div>
              <div>
                <label className="block mb-1 text-sm font-medium text-gray-700">Hasta</label>
                <Input
                  type="date"
                  value={expEnd}
                  onChange={(e) => onEndDateChange(e.target.value)}
                  className="h-9 w-full"
                />
              </div>
            </div>
          </div>

          {/* Rango por entrada */}
          <div className="flex flex-col gap-2">
            <Text className={labelCls}>Rango de fechas por entrada</Text>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
              <div>
                <label className="block mb-1 text-sm font-medium text-gray-700">Desde</label>
                <Input
                  type="date"
                  value={entryStart}
                  onChange={(e) => onEntryStartChange(e.target.value)}
                  className="h-9 w-full"
                />
              </div>
              <div>
                <label className="block mb-1 text-sm font-medium text-gray-700">Hasta</label>
                <Input
                  type="date"
                  value={entryEnd}
                  onChange={(e) => onEntryEndChange(e.target.value)}
                  className="h-9 w-full"
                />
              </div>
            </div>
          </div>

          {/* Limpiar */}
          <div className="flex justify-center">
            {isFiltered ? (
              <Button variant="outline" className="h-9" onClick={clearAll}>
                <PiTrashDuotone className="mr-1" />
                Limpiar filtros
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </Box>
  );
}
