'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Box, Button, Text, Input } from 'rizzui';
import type { Table as ReactTableType } from '@tanstack/react-table';
import StatusField from '@core/components/controlled-table/status-field';
import { PiTrashDuotone } from 'react-icons/pi';

import BranchReceptoraComboBox from '@/components/inputs/BranchReceptoraComboBox';
import type { RequestItem } from '@/services/requestService';
import type { FiltersUI } from './viewsConfig';
import { BranchService, type Branch } from '@/services/branchService';

type Props = {
  table: ReactTableType<RequestItem>;
  onApplyFilters: (f: {
    status?: string;
    branch_sender_id?: number;
    branch_receiver_id?: number;
    startDate?: string;
    endDate?: string;
    dateField?: 'issue' | 'receipt' | 'delivery';
  }) => void;
  filtersUI: FiltersUI;
  currentUserBranchId?: number;
};

const DATE_FIELD_OPTIONS = [
  { value: 'issue', label: 'Emisión' },
  { value: 'receipt', label: 'Recepción' },
  { value: 'delivery', label: 'Entrega' },
];

const toYMD = (d?: string) => (d?.trim() ? d.split('T')[0].split(' ')[0] : '');

/** Resolver branch_id del usuario sin util externa */
function resolveUserBranchId(propVal?: number): number | undefined {
  if (propVal) return Number(propVal);
  if (typeof window === 'undefined') return undefined;

  try {
    const tryKeys = ['user', 'auth', 'profile'];
    for (const key of tryKeys) {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const obj = JSON.parse(raw) as {
        branch_id?: number;
        user?: { branch_id?: number };
        session?: { user?: { branch_id?: number } };
        data?: { user?: { branch_id?: number } };
      };
      const val =
        obj?.branch_id ??
        obj?.user?.branch_id ??
        obj?.session?.user?.branch_id ??
        obj?.data?.user?.branch_id;
      if (val) return Number(val);
    }
  } catch {}

  const plain = localStorage.getItem('branch_id');
  return plain ? Number(plain) : undefined;
}

export default function RequestFilters({
  table,
  onApplyFilters,
  filtersUI,
  currentUserBranchId,
}: Props) {
  const [statusVal, setStatusVal] = useState<string>('');
  const [senderId, setSenderId] = useState<string>(''); 
  const [senderBranch, setSenderBranch] = useState<Branch | null>(null);
  const [senderMunicipalityId, setSenderMunicipalityId] = useState<number | undefined>(undefined);

  const [receiverId, setReceiverId] = useState<string>(''); 
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [dateField, setDateField] = useState<'issue' | 'receipt' | 'delivery'>('issue');

  const [resetReceiver, setResetReceiver] = useState(0);
  const lastPayloadRef = useRef<string>('');

  const showSender = !!filtersUI.showSender;
  const showReceiver = !!filtersUI.showReceiver;
  const showSedes = showSender || showReceiver;

  const resolvedUserBranchId = useMemo(
    () => resolveUserBranchId(currentUserBranchId),
    [currentUserBranchId]
  );

  function buildPayload(params?: {
    status?: string;
    sender?: string;
    receiver?: string;
    start?: string;
    end?: string;
    dateField?: 'issue' | 'receipt' | 'delivery';
  }) {
    const _status = params?.status ?? statusVal;
    const _sender = params?.sender ?? senderId;
    const _receiver = params?.receiver ?? receiverId;
    const _start = params?.start ?? start;
    const _end = params?.end ?? end;
    const _dateField = params?.dateField ?? dateField;

    const startDate = toYMD(_start);
    const endDate = toYMD(_end);
    const hasStart = !!startDate;
    const hasEnd = !!endDate;

    const base: any = {
      status: _status || undefined,
      branch_sender_id: _sender ? Number(_sender) : undefined,
      ...(showReceiver ? { branch_receiver_id: _receiver ? Number(_receiver) : undefined } : {}),
    };

    if (hasStart || hasEnd) {
      base.startDate = hasStart ? startDate : undefined;
      base.endDate = hasEnd ? endDate : undefined;
      base.dateField = _dateField;
    }
    return base;
  }

  function pushToTableAndNotify(
    params?: {
      status?: string;
      sender?: string;
      receiver?: string;
      start?: string;
      end?: string;
      dateField?: 'issue' | 'receipt' | 'delivery';
    },
    opts?: { force?: boolean }
  ) {
    const payload = buildPayload(params);

    table.getColumn('status')?.setFilterValue(payload.status ?? undefined);
    table.getColumn('branch_sender_id')?.setFilterValue(
      payload.branch_sender_id != null ? String(payload.branch_sender_id) : undefined
    );
    table.getColumn('branch_receiver_id')?.setFilterValue(
      payload.branch_receiver_id != null ? String(payload.branch_receiver_id) : undefined
    );

    const s = JSON.stringify(payload);
    if (!opts?.force && s === lastPayloadRef.current) return;
    lastPayloadRef.current = s;
    onApplyFilters(payload);
  }

  useEffect(() => {
    let ignore = false;
    (async () => {
      if (!resolvedUserBranchId) return;
      try {
        const b = await BranchService.getById(Number(resolvedUserBranchId));
        if (ignore) return;

        setSenderId(String(b.branch_id));
        setSenderBranch(b);
        setSenderMunicipalityId(b?.municipality_id ?? undefined);

        setReceiverId('');
        setResetReceiver((n) => n + 1);

        pushToTableAndNotify({ sender: String(b.branch_id), receiver: '' }, { force: true });
      } catch {
        if (ignore) return;
        setSenderId('');
        setSenderBranch(null);
        setSenderMunicipalityId(undefined);
      }
    })();

    return () => {
      ignore = true;
    };
  }, [resolvedUserBranchId]); 

  const onStatusChange = (e: unknown) => {
    const next = typeof e === 'object' && e !== null ? String((e as any).value) : String(e ?? '');
    setStatusVal(next);
    pushToTableAndNotify({ status: next });
  };

  const clearAll = () => {
    table.resetColumnFilters();
    table.getColumn('status')?.setFilterValue(undefined);
    table.getColumn('branch_sender_id')?.setFilterValue(undefined);
    table.getColumn('branch_receiver_id')?.setFilterValue(undefined);

    setStatusVal('');
    setReceiverId('');
    setStart('');
    setEnd('');
    setDateField('issue');

    setResetReceiver((n) => n + 1);

    lastPayloadRef.current = '';
    pushToTableAndNotify({ status: '', receiver: '', start: '', end: '' }, { force: true });
  };

  const labelCls = 'text-[13px] font-medium text-gray-600';
  const helpCls = 'mt-1 text-xs text-gray-500';
  const cardCls = 'rounded-xl border border-gray-200 bg-gray-50/60 p-3 md:p-4';

  return (
    <Box className="mb-4 rounded-lg border border-gray-200/80 bg-white p-4 @container">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
        {/* ——— SEDES ——— */}
        {showSedes && (
          <div className="md:col-span-8">
            <div className={cardCls}>
              <Text className="mb-2 text-[13px] font-semibold text-gray-700 tracking-wide">
                Sedes
              </Text>

              <div
                className={`grid ${
                  showSender && showReceiver ? 'md:grid-cols-12' : 'grid-cols-1'
                } gap-x-4 gap-y-3 items-end`}
              >
                {showSender && (
                  <div className={showReceiver ? 'md:col-span-6' : 'md:col-span-12'}>
                    <Text className={labelCls}>Emisora</Text>
                    <div className="rounded-md border border-gray-200 bg-white p-3 text-sm leading-5 max-w-[28rem]">
                      {!senderBranch ? (
                        <span className="text-gray-500">Cargando sede…</span>
                      ) : (
                        <div className="flex flex-col gap-0.5">
                          <span className="font-medium">{senderBranch.branch_name}</span>
                          <span className="text-gray-600">
                            ID: #{senderBranch.branch_id}
                            {typeof senderBranch.branch_type?.branch_type === 'string'
                              ? ` · Tipo: ${senderBranch.branch_type.branch_type}`
                              : senderBranch.branch_type_id
                              ? ` · Tipo ID: ${senderBranch.branch_type_id}`
                              : ''}
                          </span>
                          <span className="text-gray-600">
                            {senderBranch.municipality?.municipality
                              ? `Municipio: ${senderBranch.municipality.municipality}`
                              : senderBranch.municipality_id
                              ? `Municipio ID: ${senderBranch.municipality_id}`
                              : 'Municipio: —'}
                          </span>
                        </div>
                      )}
                    </div>
                    <p className={helpCls}>Emisor asignado por tu usuario.</p>
                  </div>
                )}

                {showReceiver && (
                  <div className={showSender ? 'md:col-span-6' : 'md:col-span-12'}>
                    <Text className={labelCls}>Receptora</Text>
                    <BranchReceptoraComboBox
                      key={resetReceiver}
                      value={receiverId ? Number(receiverId) : ''}
                      onChange={(v) => {
                        const next = v ? String(v) : '';
                        setReceiverId(next);
                        pushToTableAndNotify({ receiver: next });
                      }}
                      placeholder="Nombre de la sede receptora…"
                      activos
                      className="w-full max-w-[26rem]"
                      inputClassName="h-9 w-full"
                      dropdownClassName="min-w-[20rem] max-w-[34rem]"
                      limit={25}
                      resetTrigger={resetReceiver as any}
                      branchTypeFilter={[3,4,5,6,7,8,9,10]}
                      municipalityFilter={senderMunicipalityId}
                    />
                    <p className={helpCls}>
                      Filtrar por el nombre del servicio de salud de su municipio
                      {senderMunicipalityId ? ` (#${senderMunicipalityId})` : ''}.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        <div className={showSedes ? 'md:col-span-4' : 'md:col-span-12'}>
          <div className={cardCls}>
            <Text className="mb-2 text-[13px] font-semibold text-gray-700">Estado actual</Text>
            <Text className={labelCls}>Estado</Text>
            <StatusField
              placeholder="Seleccione estado"
              options={[
                { value: 'Autorizada', label: 'Autorizada' },
                { value: 'Completada', label: 'Completada' },
                { value: 'Lista para recoger', label: 'Lista para recoger' },
                { value: 'Enviada', label: 'Enviada' },
                { value: 'Revisada', label: 'Revisada' },
                { value: 'Cancelada', label: 'Cancelada' },
              ]}
              value={statusVal}
              onChange={onStatusChange}
              getOptionValue={(o: any) => String(o?.value)}
              className="max-w-[18rem] [&>div]:h-9 [&_button]:h-9"
              dropdownClassName="!z-50 min-w-[14rem] max-h-60 overflow-auto"
            />
            <p className={helpCls}>Filtra las solicitudes según su estado actual.</p>
          </div>
        </div>

        <div className="md:col-span-12">
          <div className={cardCls}>
            <Text className="mb-2 text-[13px] font-semibold text-gray-700">Rango de fechas</Text>

            <div className="flex flex-wrap items-end gap-x-8 gap-y-4 w-full">
              <div className="flex flex-col min-w-[14rem] max-w-[16rem] flex-shrink">
                <Text className={labelCls}>Filtrar por fecha de</Text>
                <StatusField
                  placeholder="Campo de fecha"
                  options={DATE_FIELD_OPTIONS}
                  value={dateField}
                  onChange={(e) => {
                    const val = (typeof e === 'object' && e !== null
                      ? String((e as any).value)
                      : String(e ?? 'issue')) as 'issue' | 'receipt' | 'delivery';
                    setDateField(val);
                    pushToTableAndNotify({ dateField: val });
                  }}
                  getOptionValue={(o: any) => String(o?.value)}
                  getOptionDisplayValue={(o: any) => o?.label}
                  displayValue={(selected: string) =>
                    DATE_FIELD_OPTIONS.find((o) => String(o.value) === String(selected))?.label ??
                    ''
                  }
                  className="w-full [&>div]:h-9 [&_button]:h-9"
                  dropdownClassName="!z-50 min-w-[12rem] max-h-60 overflow-auto"
                />
                <p className={`${helpCls} text-xs mt-1`}>
                  Puedes usar solo <b>Desde</b>, solo <b>Hasta</b> o ambas fechas.
                </p>
              </div>

              <div className="flex flex-col flex-grow min-w-[20rem]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
                  <div className="flex flex-col">
                    <Text className={labelCls}>Desde</Text>
                    <Input
                      type="date"
                      value={start}
                      onChange={(e) => {
                        const nextStart = e.target.value;
                        setStart(nextStart);
                        pushToTableAndNotify({ start: nextStart });
                      }}
                      className="h-9 w-full"
                    />
                  </div>
                  <div className="flex flex-col">
                    <Text className={labelCls}>Hasta</Text>
                    <Input
                      type="date"
                      value={end}
                      onChange={(e) => {
                        const nextEnd = e.target.value;
                        setEnd(nextEnd);
                        pushToTableAndNotify({ end: nextEnd });
                      }}
                      className="h-9 w-full"
                    />
                  </div>
                </div>
                <p className={`${helpCls} text-center mt-2 sm:text-center`}>
                  Filtro por rango de fechas en base al campo seleccionado.
                </p>
              </div>

              {(statusVal || senderId || receiverId || start || end) && (
                <div className="flex justify-end ml-auto min-w-[8rem]">
                  <Button size="sm" onClick={clearAll} variant="flat" className="h-9 bg-gray-200/70">
                    <PiTrashDuotone className="me-1.5 size-[17px]" /> Limpiar
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Box>
  );
}
