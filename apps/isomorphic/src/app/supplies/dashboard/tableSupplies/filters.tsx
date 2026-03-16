'use client';

import { useState } from 'react';
import { Box, Button, Flex, Input, Modal, Text, Title, Badge } from 'rizzui';
import type { Table as ReactTableType } from '@tanstack/react-table';
import SupplyForm from '@/app/supplies/dashboard/components/supplyForm';
import type { Supply } from '@/services/supplyService';
import StatusField from '@core/components/controlled-table/status-field';
import { PiMagnifyingGlassBold, PiTrashDuotone } from 'react-icons/pi';
import RequireRole from '@/components/auth/RequireRole';

type Props = {
  table: ReactTableType<Supply>;
  divisions: { value: number; label: string }[];
  onCreated: (saved: Supply) => void;
};

const statusOptions = [
  { value: '1', label: 'Activo' },
  { value: '0', label: 'Inactivo' },
];

// Render helpers (igual estilo que Gestión de Usuarios)
function renderStatusDisplay(value: string) {
  switch (value) {
    case '1':
      return (
        <div className="flex items-center">
          <Badge color="success" renderAsDot />
          <Text className="ms-2 font-medium capitalize text-green-dark">Activo</Text>
        </div>
      );
    case '0':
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
          <Text className="ms-2 font-medium capitalize text-gray">{value || 'Todos'}</Text>
        </div>
      );
  }
}

export default function Filters({ table, divisions, onCreated }: Props) {
  const [open, setOpen] = useState(false);

  const isFiltered =
    Boolean(table.getState().globalFilter) ||
    table.getState().columnFilters.length > 0;

  const statusValue = String(table.getColumn('status')?.getFilterValue() ?? '');
  const divisionValue = String(table.getColumn('division')?.getFilterValue() ?? '');

  return (
    <Box className="mb-4 @container">
      <Flex
        gap="3"
        align="center"
        justify="between"
        className="w-full flex-wrap @4xl:flex-nowrap"
      >
        <Title
          as="h3"
          className="rizzui-title-h3 order-1 whitespace-nowrap pe-4 text-base font-semibold sm:text-lg"
        >
          Insumos
        </Title>

        <Flex
          align="center"
          gap="2"
          className="order-4 @lg:grid @lg:grid-cols-3 @4xl:order-2 @4xl:flex @4xl:flex-row"
        >
          {/* ======= Filtro Estado (con visualización de etiqueta) ======= */}
          <StatusField
            placeholder="Estado"
            options={statusOptions}
            value={statusValue}
            onChange={(e) => {
              const next = typeof e === 'object' && e !== null ? String((e as any).value) : String(e ?? '');
              table.getColumn('status')?.setFilterValue(next);
            }}
            getOptionValue={(option) => option.value} 
            dropdownClassName="!z-10 h-auto"
            className="@4xl:w-40"
            getOptionDisplayValue={(option) => renderStatusDisplay(option.value as string)}
            displayValue={(selected: string) => renderStatusDisplay(selected)}
          />

          {/* ======= Filtro División (muestra label, guarda id como string) ======= */}
          <StatusField
            placeholder="División"
            options={divisions.map((d) => ({ value: String(d.value), label: d.label }))}
            value={divisionValue}
            onChange={(e) => {
              const next = typeof e === 'object' && e !== null ? String((e as any).value) : String(e ?? '');
              table.getColumn('division')?.setFilterValue(next);
            }}
            getOptionValue={(option) => option.value} 
            dropdownClassName="!z-10"
            className="@4xl:w-48"

            getOptionDisplayValue={(option) => (
              <div className="flex items-center">
                <Badge renderAsDot className="bg-gray-400" />
                <Text className="ms-2 font-medium">{option.label as string}</Text>
              </div>
            )}
            displayValue={(selected: string) => {
              const found = divisions.find((d) => String(d.value) === selected);
              return (
                <div className="flex items-center">
                  <Badge renderAsDot className="bg-gray-400" />
                  <Text className="ms-2 font-medium">{found?.label ?? 'Todos'}</Text>
                </div>
              );
            }}
          />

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
          clearable
          placeholder="Buscar código o nombre…"
          value={table.getState().globalFilter ?? ''}
          onClear={() => table.setGlobalFilter('')}
          onChange={(e) => table.setGlobalFilter(e.target.value)}
          prefix={<PiMagnifyingGlassBold className="size-4" />}
          className="order-3 h-9 w-full @2xl:order-2 @2xl:ms-auto @2xl:h-auto @2xl:max-w-60 @4xl:order-3"
        />

        <Box className="order-2 ms-4 @2xl:order-3 @2xl:ms-0 @4xl:order-4 @4xl:shrink-0">
          <RequireRole forbiddenRoles={['Encargado de bodega', 'Auxiliar de bodega']} fallback={true}>
            <Button onClick={() => setOpen(true)}>Nuevo Insumo</Button>
          </RequireRole>
        </Box>
      </Flex>

      {/* Modal Crear */}
      <Modal isOpen={open} onClose={() => setOpen(false)} size="lg">
        <div className="mx-auto w-full max-w-[820px] rounded-2xl bg-white p-8 shadow-xl">
          <Title as="h4" className="mb-6 text-xl font-semibold">Nuevo insumo</Title>
          <SupplyForm
            mode="create"
            divisions={divisions}
            onSuccess={(saved) => {
              onCreated(saved);
              setOpen(false);
            }}
            onCancel={() => setOpen(false)}
            submitLabel="Crear insumo"
          />
        </div>
      </Modal>
    </Box>
  );
}
