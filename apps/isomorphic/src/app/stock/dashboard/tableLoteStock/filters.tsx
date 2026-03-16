'use client';

import { Box, Button, Flex, Text } from 'rizzui';
import type { Table as ReactTableType } from '@tanstack/react-table';
import StatusField from '@core/components/controlled-table/status-field';
import { PiTrashDuotone } from 'react-icons/pi';
import type { Batch } from '@/services/batchService';
import { useMemo } from 'react';

type Props = {
  table: ReactTableType<Batch>;
  onApplyFilters: (f: {
    active?: boolean;
    expiration_start_date?: string;
    expiration_end_date?: string;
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
  const statusVal = String(table.getColumn('status')?.getFilterValue() ?? '');

  const isFiltered = useMemo(() => statusVal !== '', [statusVal]);

  const onStatusChange = (e: unknown) => {
    const next = typeof e === 'object' && e !== null ? String((e as any).value) : String(e ?? '');
    table.getColumn('status')?.setFilterValue(next);
    onApplyFilters({ active: next === '' ? undefined : next === '1' });
  };

  const clearAll = () => {
    table.getColumn('status')?.setFilterValue('');
    onApplyFilters({});
  };

  return (
    <Box className="mb-4 rounded-xl border border-gray-200/80 bg-white p-4 @container">
      <Flex align="center" justify="between" className="w-full flex-wrap gap-3">
        {/* Texto a la par del filtro */}
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-blue-700">
          Control de Lotes del Insumo
          </h2>
        </div>

        {/* Selector de estado */}
        <div className="flex w-full items-end gap-2 @lg:w-auto">
          <div className="flex w-full flex-col gap-1 @lg:w-auto">
            <Text className="text-[13px] font-medium text-gray-600">Estado</Text>
            <StatusField
              placeholder="Estado"
              options={[
                { value: '', label: 'Todos' },       
                { value: '1', label: 'Activo' },
                { value: '0', label: 'Inactivo' },
              ]}
              value={statusVal}
              onChange={onStatusChange}
              getOptionValue={(o) => o.value}
              className="w-full @lg:w-44"
              dropdownClassName="!z-50 min-w-[10rem] max-h-60 overflow-auto"
              getOptionDisplayValue={(o) => StatusChip(String(o.value))}
              displayValue={(selected: string) => StatusChip(selected)}
            />
          </div>

          {/* Botón limpiar */}
          <Button
            size="sm"
            onClick={clearAll}
            variant="flat"
            className="h-9 bg-gray-200/70"
            aria-label="Limpiar filtros"
          >
            <PiTrashDuotone className="me-1.5 size-[17px]" /> Limpiar
          </Button>
        </div>
      </Flex>
    </Box>
  );
}
