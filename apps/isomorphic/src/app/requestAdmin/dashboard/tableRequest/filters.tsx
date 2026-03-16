'use client';

import { useEffect, useRef, useState } from 'react';
import { Box, Button, Text, Input } from 'rizzui';
import type { Table as ReactTableType } from '@tanstack/react-table';
import StatusField from '@core/components/controlled-table/status-field';
import { PiTrashDuotone } from 'react-icons/pi';

import BranchEmisoraComboBox from '@/components/inputs/BranchEmisoraComboBox';
import BranchReceptoraComboBox from '@/components/inputs/BranchReceptoraComboBox';

import type { RequestItem } from '@/services/requestService';
import type { FiltersUI, RequestViewId } from './viewsConfig';
import { BranchService } from '@/services/branchService';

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
  viewId: RequestViewId; // <- ya lo estabas pasando desde RequestsTable
};

const DATE_FIELD_OPTIONS = [
  { value: 'issue', label: 'Emisión' },
  { value: 'receipt', label: 'Recepción' },
  { value: 'delivery', label: 'Entrega' },
];

const toYMD = (d?: string) => (d?.trim() ? d.split('T')[0].split(' ')[0] : '');

export default function RequestFilters({ table, onApplyFilters, filtersUI, viewId }: Props) {
  const [statusVal, setStatusVal] = useState<string>('');
  const [senderId, setSenderId] = useState<string>('');     // emisora
  const [receiverId, setReceiverId] = useState<string>(''); // receptora

  // >>> Nuevo: municipio de la sede emisora seleccionada
  const [senderMunicipalityId, setSenderMunicipalityId] = useState<number | undefined>(undefined);

  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [dateField, setDateField] = useState<'issue' | 'receipt' | 'delivery'>('issue');

  const [resetSender, setResetSender] = useState(0);
  const [resetReceiver, setResetReceiver] = useState(0);

  const lastPayloadRef = useRef<string>('');

  const showSender = !!filtersUI.showSender;
  const showReceiver = !!filtersUI.showReceiver;
  const showSedes = showSender || showReceiver;

  function pushToTableAndNotify(
    _status = statusVal,
    _sender = senderId,
    _receiver = receiverId,
    _start = start,
    _end = end,
    _dateField = dateField
  ) {
    table.getColumn('status')?.setFilterValue(_status || undefined);
    table.getColumn('branch_sender_id')?.setFilterValue(_sender || undefined);
    table.getColumn('branch_receiver_id')?.setFilterValue(_receiver || undefined);

    const startDate = toYMD(_start);
    const endDate = toYMD(_end);
    const hasRange = !!startDate || !!endDate;

    const payload: any = {
      status: _status || undefined,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      ...(hasRange ? { dateField: _dateField } : {}),
      ...(showSender ? { branch_sender_id: _sender ? Number(_sender) : undefined } : {}),
      ...(showReceiver ? { branch_receiver_id: _receiver ? Number(_receiver) : undefined } : {}),
    };

    const s = JSON.stringify(payload);
    if (s !== lastPayloadRef.current) {
      lastPayloadRef.current = s;
      onApplyFilters(payload);
    }
  }

  const onStatusChange = (e: unknown) => {
    const next = typeof e === 'object' && e !== null ? String((e as any).value) : String(e ?? '');
    setStatusVal(next);
    pushToTableAndNotify(next);
  };

  // >>> Cambiado: al cambiar Emisora, buscamos su municipality_id y
  //     reseteamos Receptora para que ahora filtre por ese municipio
  const onSenderChange = async (nextId?: number | '' | null) => {
    const next = nextId ? String(nextId) : '';
    setSenderId(next);

    // limpiar receptora cuando cambia emisora
    setReceiverId('');
    setResetReceiver((n) => n + 1);

    // obtener municipio de la emisora seleccionada para filtrar receptora
    if (next) {
      try {
        const b = await BranchService.getById(Number(next));
        const muni = b?.municipality_id ?? undefined;
        setSenderMunicipalityId(muni);
      } catch {
        setSenderMunicipalityId(undefined);
      }
    } else {
      setSenderMunicipalityId(undefined);
    }

    // notificar tabla con nuevo sender y receptor limpio
    pushToTableAndNotify(undefined, next, '');
  };

  const onReceiverChange = (nextId?: number | '' | null) => {
    const next = nextId ? String(nextId) : '';
    setReceiverId(next);
    pushToTableAndNotify(undefined, undefined, next);
  };

  const onDateFieldChange = (e: unknown) => {
    const val = (typeof e === 'object' && e !== null ? String((e as any).value) : String(e ?? 'issue')) as
      | 'issue'
      | 'receipt'
      | 'delivery';
    setDateField(val);
    pushToTableAndNotify(undefined, undefined, undefined, undefined, undefined, val);
  };

  const onStartChange = (v: string) => {
    setStart(v);
    pushToTableAndNotify(undefined, undefined, undefined, v, end);
  };
  const onEndChange = (v: string) => {
    setEnd(v);
    pushToTableAndNotify(undefined, undefined, undefined, start, v);
  };

  const clearAll = () => {
    table.getColumn('status')?.setFilterValue(undefined);
    table.getColumn('branch_sender_id')?.setFilterValue(undefined);
    table.getColumn('branch_receiver_id')?.setFilterValue(undefined);

    setStatusVal('');
    setSenderId('');
    setReceiverId('');
    setSenderMunicipalityId(undefined);
    setStart('');
    setEnd('');
    setDateField('issue');

    lastPayloadRef.current = '';
    onApplyFilters({});

    setResetSender((n) => n + 1);
    setResetReceiver((n) => n + 1);
  };

  const labelCls = 'text-[13px] font-medium text-gray-600';
  const helpCls = 'mt-1 text-xs text-gray-500';
  const cardCls = 'rounded-xl border border-gray-200 bg-gray-50/60 p-3 md:p-4';

  const isGenerales = viewId === 'generales';
  const isRecibidas = viewId === 'recibidas';

  return (
    <Box className="mb-4 rounded-lg border border-gray-200/80 bg-white p-4 @container">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
        {/* ——— SEDES ——— */}
        {(showSender || showReceiver) && (
          <div className="md:col-span-8">
            <div className={cardCls}>
              <Text className="mb-2 text-[13px] font-semibold text-gray-700 tracking-wide">Sedes</Text>

              <div
                className={
                  showSender && showReceiver
                    ? 'grid grid-cols-1 md:grid-cols-12 gap-x-4 gap-y-3 items-end'
                    : 'grid grid-cols-1 gap-3 items-end'
                }
              >
                {/* Emisora (Distritos) */}
                {showSender && (
                  <div className={showSender && showReceiver ? 'md:col-span-6' : 'md:col-span-12'}>
                    <Text className={labelCls}>Emisora</Text>
                    <div className="w-full max-w-[26rem]">
                      <BranchEmisoraComboBox
                        key={resetSender}
                        value={senderId ? Number(senderId) : ''}
                        onChange={onSenderChange}
                        placeholder="Nombre de la sede emisora…"
                        activos={true}
                        className="w-full"
                        inputClassName="h-9 w-full"
                        dropdownClassName="min-w-[20rem] max-w-[34rem]"
                        limit={25}
                        resetTrigger={resetSender as any}
                      />
                    </div>
                    <p className={helpCls}>Selecciona la sede que envía la solicitud.</p>
                  </div>
                )}

                {/* Receptora (depende de la vista) */}
                {showReceiver && (
                  <div className={showSender && showReceiver ? 'md:col-span-6' : 'md:col-span-12'}>
                    <Text className={labelCls}>Receptora</Text>
                    <div className="w-full max-w-[26rem]">
                      {isGenerales ? (
                        // Generales -> Receptora: Servicios (filtrados por municipio de la Emisora)
                        <BranchReceptoraComboBox
                          key={resetReceiver}
                          value={receiverId ? Number(receiverId) : ''}
                          onChange={onReceiverChange}
                          placeholder="Nombre de la sede receptora…"
                          activos={true}
                          className="w-full"
                          inputClassName="h-9 w-full"
                          dropdownClassName="min-w-[20rem] max-w-[34rem]"
                          limit={25}
                          resetTrigger={resetReceiver as any}
                          municipalityFilter={senderMunicipalityId} // <<< FILTRO CLAVE
                        />
                      ) : isRecibidas ? (
                        // Recibidas -> Receptora: Distritos (filtrados por municipio de la Emisora fija si la hay)
                        <BranchEmisoraComboBox
                          key={resetReceiver}
                          value={receiverId ? Number(receiverId) : ''}
                          onChange={onReceiverChange}
                          placeholder="Nombre de la sede receptora…"
                          activos={true}
                          className="w-full"
                          inputClassName="h-9 w-full"
                          dropdownClassName="min-w-[20rem] max-w-[34rem]"
                          limit={25}
                          resetTrigger={resetReceiver as any}
                          municipalityFilter={senderMunicipalityId} // <<< FILTRO CLAVE
                        />
                      ) : (
                        // Fallback
                        <BranchReceptoraComboBox
                          key={resetReceiver}
                          value={receiverId ? Number(receiverId) : ''}
                          onChange={onReceiverChange}
                          placeholder="Nombre de la sede receptora…"
                          activos={true}
                          className="w-full"
                          inputClassName="h-9 w-full"
                          dropdownClassName="min-w-[20rem] max-w-[34rem]"
                          limit={25}
                          resetTrigger={resetReceiver as any}
                          municipalityFilter={senderMunicipalityId}
                        />
                      )}
                    </div>
                    <p className={helpCls}>
                      Selecciona la sede que recibe la solicitud{senderMunicipalityId ? ' (mismo municipio que la emisora)' : ''}.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ——— ESTADO ——— */}
        <div className={showSedes ? 'md:col-span-4' : 'md:col-span-12'}>
          <div className={`${cardCls} h-full`}>
            <Text className="mb-2 text-[13px] font-semibold text-gray-700 tracking-wide">
              Estado actual de la solicitud
            </Text>
            <Text className={labelCls}>Estado</Text>
            <div className="w-full max-w-[16rem]">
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
                className="w-full [&>div]:h-9 [&_button]:h-9"
                dropdownClassName="!z-50 min-w-[12rem] max-h-60 overflow-auto"
              />
            </div>
            <p className={helpCls}>Filtra las solicitudes por su estado actual.</p>
          </div>
        </div>

        {/* ——— RANGO DE FECHAS ——— */}
        <div className="md:col-span-12">
          <div className="rounded-xl border border-gray-200 bg-gray-50/60 p-3 md:p-4">
            <Text className="mb-2 text-[13px] font-semibold text-gray-700 tracking-wide">
              Rango de fechas
            </Text>

            <div className="grid grid-cols-12 gap-x-6 gap-y-3 items-start">
              <div className="col-span-12 md:col-span-3">
                <Text className="text-[13px] font-medium text-gray-600 mb-1">Filtrar por fecha de</Text>
                <StatusField
                  placeholder="Campo de fecha"
                  options={DATE_FIELD_OPTIONS}
                  value={dateField}
                  onChange={onDateFieldChange}
                  getOptionValue={(o: any) => String(o?.value)}
                  getOptionDisplayValue={(o: any) => o?.label}
                  displayValue={(selected: string) =>
                    DATE_FIELD_OPTIONS.find((o) => String(o.value) === String(selected))?.label ?? ''
                  }
                  className="w-full [&>div]:h-9 [&_button]:h-9"
                  dropdownClassName="!z-50 min-w-[12rem] max-h-60 overflow-auto"
                />
                <p className="mt-1 text-xs text-gray-500">Selecciona el tipo de fecha a usar.</p>
              </div>

              <div className="col-span-12 md:col-span-9">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
                  <div>
                    <Text className="text-[13px] font-medium text-gray-600 mb-1">Desde</Text>
                    <Input
                      type="date"
                      value={start}
                      onChange={(e) => onStartChange(e.target.value)}
                      className="h-9 w-full"
                    />
                  </div>

                  <div>
                    <Text className="text-[13px] font-medium text-gray-600 mb-1">Hasta</Text>
                    <Input
                      type="date"
                      value={end}
                      onChange={(e) => onEndChange(e.target.value)}
                      className="h-9 w-full"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <p className="mt-1 text-xs text-gray-500 text-center sm:text-center">
                      Filtra las solicitudes según el rango de fechas seleccionadas.
                    </p>
                  </div>
                </div>
              </div>

              {(statusVal || senderId || receiverId || start || end) && (
                <div className="col-span-12 flex md:justify-end">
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
