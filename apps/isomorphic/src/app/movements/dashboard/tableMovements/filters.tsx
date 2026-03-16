'use client';

import { useEffect, useRef, useState } from 'react';
import { Box, Button, Text, Input } from 'rizzui';
import type { Table as ReactTableType } from '@tanstack/react-table';
import StatusField from '@core/components/controlled-table/status-field';
import { PiTrashDuotone, PiPlusBold } from 'react-icons/pi';

import { BranchService } from '@/services/branchService';
import { MovementTypeService } from '@/services/movementTypeService';
import type { MovementItem, MovementDirection } from '@/services/movementService';

import BranchComboBox from '@/components/inputs/BranchComboBox';
import SupplyComboBox from '@/components/inputs/SupplyComboBox';
import BranchTypeComboBox from '@/components/inputs/BranchTypeComboBox';

import MovementCreateModal from '@/app/movements/dashboard/components/movementForm';
import RequireRole from '@/components/auth/RequireRole';

import { generateMovementsPdf } from '@/pdf/generatePdf/movementReport';

type Props = {
  table: ReactTableType<MovementItem>;
  onApplyFilters?: (f: {
    active?: boolean;
    branch_type_id?: number;
    branch_id?: number;
    movement_direction?: MovementDirection;
    movement_type_id?: number;
    supply_id?: number;
    start_date?: string;
    end_date?: string;
    reference_document?: string;
    requisition_no?: string;
  }) => void;
  isAdmin?: boolean;
};

const Dot = ({ className = '' }: { className?: string }) => (
  <span className={`inline-block size-2.5 rounded-full ${className}`} />
);
const NeutralChip = (label?: string) => (
  <div className="flex items-center whitespace-nowrap">
    <Dot className="bg-gray-400" />
    <Text className="ms-2 truncate font-medium">{label ?? 'Todos'}</Text>
  </div>
);

const toYMD = (v?: string) => (v ? v.trim() || undefined : undefined);

// Safely set a column filter — some table instances may not include the
// 'requisition_no' or 'reference_document' columns, and `table.getColumn`
// can throw in that case. Wrap in try/catch to avoid the "Column with id
// '...' does not exist" error while still sending the values to the API.
const safeSetColumnFilter = (table: ReactTableType<MovementItem>, id: string, value: unknown) => {
  try {
    // getColumn may throw if the column isn't defined; optional chaining
    // still prevents calling setFilterValue on undefined, but the call to
    // getColumn itself can throw in some TanStack versions.
    const col = table.getColumn(id as any);
    col?.setFilterValue(value);
  } catch (e) {
    // ignore missing column — we still send the value to the backend
  }
};

export default function MovementFilters({ table, onApplyFilters, isAdmin }: Props) {
  const [types, setTypes] = useState<{ value: number; label: string }[]>([]);
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [requisitionNo, setRequisitionNo] = useState('');
  const [referenceDocument, setReferenceDocument] = useState('');

  const statusVal = String(table.getColumn('status')?.getFilterValue() ?? '');
  const branchVal = String(table.getColumn('branch')?.getFilterValue() ?? '');
  const typeVal   = String(table.getColumn('movement_type')?.getFilterValue() ?? '');
  const dirVal    = String(table.getColumn('direction')?.getFilterValue() ?? '');
  const supplyVal = String(table.getColumn('supply')?.getFilterValue() ?? '');

  const [branchTypeId, setBranchTypeId] = useState<number | ''>('');
  const [resetSupplies, setResetSupplies] = useState(0);
  const [resetBranches, setResetBranches] = useState(0);

  const lastPayloadRef = useRef<string>('');
  const [openCreate, setOpenCreate] = useState(false);

  const setBranchTypeFilter = (val: string) => {
    const col = table.getColumn('branch_type_id') ?? table.getColumn('branch_type');
    col?.setFilterValue(val);
  };

  useEffect(() => {
    (async () => {
      try {
        const t = await MovementTypeService.list();
        setTypes(t.map((m: any) => ({ value: m.movement_type_id, label: m.movement_type })));
      } catch {}
      BranchService.getAll().catch(() => undefined);
    })();
  }, []);

  useEffect(() => {
    const range = start || end ? { start: start || undefined, end: end || undefined } : undefined;
    table.getColumn('movement_date')?.setFilterValue(range);
  }, [start, end, table]);

  useEffect(() => {
    const cf = table.getState().columnFilters as Array<{ id: string; value: unknown }>;
    if (Array.isArray(cf) && cf.some((f) => f.id === 'branch_type')) {
      table.setColumnFilters(cf.filter((f) => f.id !== 'branch_type'));
    }
    table.getColumn('branch_type_id')?.toggleVisibility?.(false);
    // ensure filter-only columns are hidden in the UI
    table.getColumn('requisition_no')?.toggleVisibility?.(false);
    table.getColumn('reference_document')?.toggleVisibility?.(false);
  }, [table]);

  function applyNow(next?: Partial<{
    status: string; branch: string; type: string; dir: string;
    supply: string; start: string; end: string; branch_type_id: string;
    requisition_no: string; reference_document: string;
  }>) {
    const _status = (next?.status ?? statusVal) as string;
    const _branch = (next?.branch ?? branchVal) as string;
    const _type   = (next?.type ?? typeVal) as string;
    const _dir    = (next?.dir ?? dirVal) as string;
    const _supply = (next?.supply ?? supplyVal) as string;
    const _start  = next?.start ?? start;
    const _end    = next?.end ?? end;
    const _branchType = (next?.branch_type_id ?? (branchTypeId === '' ? '' : String(branchTypeId))) as string;
     const _requisitionNo = (next?.requisition_no ?? requisitionNo).trim();
     const _referenceDocument = (next?.reference_document ?? referenceDocument).trim();

    table.getColumn('status')?.setFilterValue(_status);
    table.getColumn('branch')?.setFilterValue(_branch);
    table.getColumn('movement_type')?.setFilterValue(_type);
    table.getColumn('direction')?.setFilterValue(_dir);
    table.getColumn('supply')?.setFilterValue(_supply);
      const sendRequisition = _requisitionNo ? _requisitionNo : '';
      const sendReference = !_requisitionNo && _referenceDocument ? _referenceDocument : '';
    safeSetColumnFilter(table, 'requisition_no', sendRequisition);
    safeSetColumnFilter(table, 'reference_document', sendReference);
    setBranchTypeFilter(_branchType);

    const payload = {
        active: _status === '' ? undefined : _status === '1',
      branch_type_id: _branchType ? Number(_branchType) : undefined,
      branch_id: _branch ? Number(_branch) : undefined,
      movement_type_id: _type ? Number(_type) : undefined,
      movement_direction: _dir ? (_dir as MovementDirection) : undefined,
      supply_id: _supply ? Number(_supply) : undefined,
      start_date: toYMD(_start),
      end_date: toYMD(_end),
       requisition_no: sendRequisition || undefined,
       reference_document: sendReference || undefined,
    };
  // DEBUG: show constructed payload so developer can inspect network vs payload
  console.log('[MovementFilters] applyNow payload:', payload);

    const s = JSON.stringify(payload);
    if (s !== lastPayloadRef.current) {
      lastPayloadRef.current = s;
      onApplyFilters?.(payload);
    }
  }

  const onStatus = (e: unknown) => applyNow({ status: String((e as any)?.value ?? e ?? '') });
  const onType   = (e: unknown) => applyNow({ type: String((e as any)?.value ?? e ?? '') });
  const onDir    = (e: unknown) => applyNow({ dir: String((e as any)?.value ?? e ?? '') });
  const onSupply = (id?: number | '' | null) => applyNow({ supply: String(id ?? '') });
  const onBranch = (id?: number | '' | null) => applyNow({ branch: String(id ?? '') });

  const onBranchType = (id?: number | '' | null) => {
    const val = id === '' || id === null || id === undefined ? '' : Number(id);
    setBranchTypeId(val === '' ? '' : val);
    table.getColumn('branch')?.setFilterValue('');
    setBranchTypeFilter(String(val));
    applyNow({ branch_type_id: String(val), branch: '' });
    setResetBranches((n) => n + 1);
  };

  const onStart = (v: string) => { setStart(v); applyNow({ start: v }); };
  const onEnd   = (v: string) => { setEnd(v);   applyNow({ end: v });   };

  const onRequisitionNo = (v: string) => {
    setRequisitionNo(v);
    if (v && v.trim() !== '') setReferenceDocument('');
    applyNow({ requisition_no: v, reference_document: '' });
  };
  const onReferenceDocument = (v: string) => {
    setReferenceDocument(v);
    if (v && v.trim() !== '') setRequisitionNo('');
    applyNow({ reference_document: v, requisition_no: '' });
  };

  const clearAll = () => {
    table.resetColumnFilters();
    setStart(''); setEnd('');
    setBranchTypeId('');
    setRequisitionNo(''); setReferenceDocument('');
    table.getColumn('branch')?.setFilterValue('');
    lastPayloadRef.current = '';
    applyNow({ status: '', branch_type_id: '', branch: '', type: '', dir: '', supply: '', start: '', end: '', requisition_no: '', reference_document: '' });
    setResetSupplies((n) => n + 1);
    setResetBranches((n) => n + 1);
  };

  function currentPayload() {
    const _status = String(table.getColumn('status')?.getFilterValue() ?? '');
    const _branch = String(table.getColumn('branch')?.getFilterValue() ?? '');
    const _type   = String(table.getColumn('movement_type')?.getFilterValue() ?? '');
    const _dir    = String(table.getColumn('direction')?.getFilterValue() ?? '');
    const _supply = String(table.getColumn('supply')?.getFilterValue() ?? '');
    const _branchType = branchTypeId === '' ? '' : String(branchTypeId);
    return {
      active: _status === '' ? undefined : _status === '1',
      branch_type_id: _branchType ? Number(_branchType) : undefined,
      branch_id: _branch ? Number(_branch) : undefined,
      movement_type_id: _type ? Number(_type) : undefined,
      movement_direction: _dir ? (_dir as MovementDirection) : undefined,
      supply_id: _supply ? Number(_supply) : undefined,
      start_date: toYMD(start),
      end_date: toYMD(end),
    };
  }

  function handleCreated() {
    setOpenCreate(false);
    onApplyFilters?.(currentPayload());
  }

  const cardTitleCls = 'mb-2 text-sm font-semibold text-gray-900';
  const labelCls = 'text-[12px] font-medium text-gray-600';
  const helpCls = 'mt-0.5 text-[11px] text-gray-500';

  async function handleExportPdf() {
  const statusMap: Record<string, string> = { '1': 'Activo', '0': 'Inactivo', '': 'Todos' };

  const statusLabel = statusMap[statusVal] ?? 'Todos';
  const typeLabel =
    typeVal && typeVal !== '0'
      ? (types.find(t => String(t.value) === String(typeVal))?.label ?? `#${typeVal}`)
      : 'Todos';
  const directionLabel = dirVal || 'Todos';
  const supplyLabel = supplyVal ? `#${supplyVal}` : 'Todos';
  const branchTypeLabel = branchTypeId === '' ? 'Todos' : `#${branchTypeId}`;
  const branchLabel = branchVal ? `#${branchVal}` : 'Todos';

  await generateMovementsPdf(table as any, {
    leftLogo: '/ddriss/MSPAS2.png',
    statusLabel,
    typeLabel,
    directionLabel,
    supplyLabel,
    branchTypeLabel,
    branchLabel,
    startDate: start || undefined,
    endDate: end || undefined,
    showBranchType: !!isAdmin,
    showBranch:     !!isAdmin,
  });
}

  return (
    <section className="space-y-2">
      {/* GRID 12 COLS: Movimientos 7/12 (xl 6/12), Detalles 5/12 (xl 6/12) */}
      <div className="grid grid-cols-1 gap-2 lg:grid-cols-12 lg:items-start">
        {/* Movimientos */}
        <Box className="h-full rounded-lg border border-gray-200/80 bg-white p-3 lg:col-span-7 xl:col-span-6">
          <Text className={cardTitleCls}>Movimientos</Text>

          {/* Tipo + Dirección (con max-w para acotar largos) */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="flex min-w-0 flex-col gap-1">
              <Text className={labelCls}>Tipo de movimiento</Text>
              <StatusField
                placeholder="Tipo"
                options={[{ value: '0', label: 'Tipo' }, ...types]}
                value={typeVal}
                onChange={onType}
                getOptionValue={(o: any) => String(o?.value)}
                className="h-10 w-full max-w-[24rem] [&>div]:h-10"
                dropdownClassName="!z-50 max-h-56 min-w-[12rem] overflow-auto"
                getOptionDisplayValue={(o: any) => NeutralChip(o?.label)}
                displayValue={(selected: string) => {
                  const label =
                    selected && selected !== '0'
                      ? types.find((t) => String(t.value) === selected)?.label
                      : 'Tipo';
                  return NeutralChip(label);
                }}
              />
              <p className={helpCls}>Filtra por el tipo de movimiento.</p>
            </div>

            <div className="flex min-w-0 flex-col gap-1">
              <Text className={labelCls}>Dirección</Text>
              <StatusField
                placeholder="Dirección"
                options={[
                  { value: '', label: 'Dirección' },
                  { value: 'Entrada', label: 'Entrada' },
                  { value: 'Salida', label: 'Salida' },
                ]}
                value={dirVal}
                onChange={onDir}
                getOptionValue={(o: any) => String(o?.value)}
                className="h-10 w-full max-w-[20rem] [&>div]:h-10"
                dropdownClassName="!z-50 max-h-56 min-w-[10rem] overflow-auto"
                getOptionDisplayValue={(o: any) => NeutralChip(o?.label)}
                displayValue={(selected: string) =>
                  NeutralChip(
                    selected && ['Entrada', 'Salida'].includes(selected) ? selected : 'Dirección'
                  )
                }
              />
              <p className={helpCls}>Entrada o salida.</p>
            </div>
          </div>

          {/* Rangos de fecha (inputs más cortos) */}
          <div className="mt-3">
            <Text className={cardTitleCls}>Rangos de fecha</Text>
            <div className="grid grid-cols-1 items-end gap-2 sm:grid-cols-2">
              <div className="flex flex-col">
                <Text className="mb-0.5 text-[11px] leading-tight text-gray-600">Desde</Text>
                <Input
                  type="date"
                  value={start}
                  onChange={(e) => onStart(e.target.value)}
                  className="h-10 w-full max-w-[16rem]"
                />
              </div>
              <div className="flex flex-col">
                <Text className="mb-0.5 text-[11px] leading-tight text-gray-600">Hasta</Text>
                <Input
                  type="date"
                  value={end}
                  onChange={(e) => onEnd(e.target.value)}
                  className="h-10 w-full max-w-[16rem]"
                />
              </div>
            </div>
            <p className={helpCls}>Filtra por el rango seleccionado.</p>
          </div>
        </Box>

        {/* Detalles */}
        <Box className="h-full rounded-lg border border-gray-200/80 bg-white p-4 lg:col-span-5 xl:col-span-6">
          <Text className={cardTitleCls}>Detalles</Text>

          <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
            {/* Estado */}
            <div className="flex min-w-0 flex-col gap-1">
              <Text className={labelCls}>Estado</Text>
              <StatusField
                placeholder="Estado"
                options={[
                  { value: '', label: 'Estado' },
                  { value: '1', label: 'Activo' },
                  { value: '0', label: 'Inactivo' },
                ]}
                value={statusVal}
                onChange={onStatus}
                getOptionValue={(o: any) => String(o?.value)}
                className="w-full max-w-[20rem] [&>div]:h-10 [&_[data-slot='trigger']]:h-10 [&_[data-slot='trigger']]:px-3"
                dropdownClassName="!z-50 min-w-[10rem] max-h-56 overflow-auto rounded-md border border-gray-200 shadow-md"
                getOptionDisplayValue={(o: any) => NeutralChip(o?.label)}
                displayValue={(selected: string) => {
                  const map: Record<string, string> = { '1': 'Activo', '0': 'Inactivo', '': 'Estado' };
                  return NeutralChip(map[selected] ?? 'Estado');
                }}
              />
              <p className={helpCls}>Activos / inactivos.</p>
            </div>

            {/* Tipo de sede (admin) */}
            <RequireRole forbiddenRoles={['Auxiliar de bodega']} fallback={true}>
              {isAdmin && (
                <div className="flex min-w-0 flex-col gap-1">
                  <Text className={labelCls}>Tipo de sede</Text>
                  <BranchTypeComboBox
                    value={branchTypeId === '' ? '' : Number(branchTypeId)}
                    onChange={(id) => onBranchType(id ?? '')}
                    onlyActive
                    showAllOption
                    className="w-full max-w-[20rem] [&>*]:h-10 [&_button]:h-10"
                    dropdownClassName="!z-50 min-w-[12rem] max-h-56 p-1 [&_*]:text-sm [&_li]:py-1 [&_li]:h-8 [&_button]:h-8"
                  />
                  <p className={helpCls}>Restringe por tipo.</p>
                </div>
              )}
            </RequireRole>

            {/* Insumo (fila completa) */}
            <div className="flex min-w-0 flex-col gap-1 sm:col-span-2">
              <Text className={labelCls}>Insumo</Text>
              <SupplyComboBox
                key={resetSupplies}
                value={supplyVal ? Number(supplyVal) : ''}
                onChange={(id) => onSupply(id ?? '')}
                placeholder="Código o nombre…"
                activos
                className="w-full"
                inputClassName="h-10 w-full"
                dropdownClassName="min-w-[24rem] max-w-[40rem]"
                limit={25}
                resetTrigger={resetSupplies}
              />
              <p className={helpCls}>Buscar por código o nombre.</p>
            </div>

            {/* Sede (fila completa, solo admin) */}
            <RequireRole forbiddenRoles={['Auxiliar de bodega']} fallback={true}>
              {isAdmin && (
                <div className="flex min-w-0 flex-col gap-1 sm:col-span-2">
                  <Text className={labelCls}>Sede</Text>
                  <BranchComboBox
                    key={resetBranches}
                    value={branchVal ? Number(branchVal) : ''}
                    onChange={(id) => onBranch(id ?? '')}
                    placeholder="Nombre de la sede…"
                    activos
                    branchTypeFilter={branchTypeId === '' ? undefined : Number(branchTypeId)}
                    className="w-full"
                    inputClassName="h-10 w-full"
                    dropdownClassName="min-w-[24rem] max-w-[40rem]"
                    limit={25}
                    resetTrigger={resetBranches}
                  />
                  <p className={helpCls}>Sede del movimiento.</p>
                </div>
              )}
            </RequireRole>

            {/* Requisition no */}
            <div className="flex min-w-0 flex-col gap-1">
              <Text className={labelCls}>No. Requisición</Text>
              <Input
                value={requisitionNo}
                onChange={(e) => onRequisitionNo(e.target.value)}
                disabled={Boolean(referenceDocument)}
                placeholder="Número de requisición..."
                className="h-10 w-full max-w-[20rem]"
              />
              <p className={helpCls}>Filtra por número de requisición.</p>
            </div>

            {/* Reference document */}
            <div className="flex min-w-0 flex-col gap-1">
              <Text className={labelCls}>Documento de referencia</Text>
              <Input
                value={referenceDocument}
                onChange={(e) => onReferenceDocument(e.target.value)}
                disabled={Boolean(requisitionNo)}
                placeholder="Documento de referencia..."
                className="h-10 w-full max-w-[20rem]"
              />
              <p className={helpCls}>Filtra por documento de referencia.</p>
            </div>
          </div>
        </Box>
      </div>

      {/* Acciones */}
      <div className="flex justify-end gap-2">
        <Button type="button" size="sm" onClick={clearAll} variant="flat" className="h-10 bg-gray-200/70">
          <PiTrashDuotone className="me-1.5 size-[17px]" /> Limpiar
        </Button>
        <Button type="button" size="sm" onClick={handleExportPdf} variant="outline" className="h-10">
          Imprimir PDF
        </Button>
        <RequireRole forbiddenRoles={['Auxiliar de bodega', 'Encargado de bodega']} fallback={true}>
          <Button type="button" size="sm" onClick={() => setOpenCreate(true)} className="h-10">
            <PiPlusBold className="me-2 size-[18px]" /> Nuevo movimiento
          </Button>
        </RequireRole>
      </div>

      {openCreate && (
        <MovementCreateModal onClose={() => setOpenCreate(false)} onCreated={handleCreated} />
      )}
    </section>
  );
}
