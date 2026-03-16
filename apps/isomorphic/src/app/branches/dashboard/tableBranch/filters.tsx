'use client';

import { useEffect, useMemo, useState } from 'react';
import { Box, Button, Flex, Input, Text, Badge } from 'rizzui';
import type { Table as ReactTableType } from '@tanstack/react-table';
import { PiMagnifyingGlassBold, PiTrashDuotone } from 'react-icons/pi';
import StatusField from '@core/components/controlled-table/status-field';

import {
  CatalogService,
  type BranchType,
  type Municipality,
} from '@/services/catalogoService';
import { BranchService, type Branch } from '@/services/branchService';

const statusOptions = [
  { value: 'active', label: 'Activo' },
  { value: 'inactive', label: 'Inactivo' },
];

interface Props<T extends Record<string, any>> {
  table: ReactTableType<T>;
}

function uniqueBy<T, K extends string | number>(
  arr: T[],
  key: (t: T) => K | null | undefined
): T[] {
  const map = new Map<K, T>();
  for (const x of arr) {
    const k = key(x);
    if (k !== null && k !== undefined && !map.has(k)) map.set(k, x);
  }
  return Array.from(map.values());
}

function renderStatusChip(value: string) {
  if (value === 'active') {
    return (
      <div className="flex items-center">
        <Badge color="success" renderAsDot />
        <Text className="ms-2 font-medium text-green-dark">Activo</Text>
      </div>
    );
  }
  if (value === 'inactive') {
    return (
      <div className="flex items-center">
        <Badge color="danger" renderAsDot />
        <Text className="ms-2 font-medium text-red-dark">Inactivo</Text>
      </div>
    );
  }
  return (
    <div className="flex items-center">
      <Badge renderAsDot className="bg-gray-400" />
      <Text className="ms-2 font-medium text-gray-600">Todos</Text>
    </div>
  );
}

function renderMultiDisplay(selectedIds: number[], options: { value: number; label: string }[]) {
  if (!selectedIds?.length) {
    return (
      <div className="flex items-center">
        <Badge renderAsDot className="bg-gray-400" />
        <Text className="ms-2 font-medium text-gray-600">Todos</Text>
      </div>
    );
  }
  const labels = selectedIds
    .map((id) => options.find((o) => o.value === id)?.label)
    .filter(Boolean) as string[];

  if (labels.length === 1) {
    return (
      <div className="flex items-center">
        <Badge renderAsDot className="bg-gray-600" />
        <Text className="ms-2 font-medium">{labels[0]}</Text>
      </div>
    );
  }
  if (labels.length === 2) {
    return (
      <div className="flex items-center">
        <Badge renderAsDot className="bg-gray-600" />
        <Text className="ms-2 font-medium">{labels[0]} · {labels[1]}</Text>
      </div>
    );
  }
  return (
    <div className="flex items-center">
      <Badge renderAsDot className="bg-gray-600" />
      <Text className="ms-2 font-medium">
        {labels[0]} +{labels.length - 1} más
      </Text>
    </div>
  );
}

export default function BranchFilters<TData extends Record<string, any>>({ table }: Props<TData>) {
  const [types, setTypes] = useState<BranchType[]>([]);
  const [munis, setMunis] = useState<Municipality[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        setErr(null);
        try {
          const [bt, mm] = await Promise.all([
            CatalogService.getBranchTypes(),
            CatalogService.getMunicipalities(),
          ]);
          setTypes(bt);
          setMunis(mm);
        } catch (e: any) {
          const is404 = e?.response?.status === 404;
          if (!is404) setErr(e?.message || 'No se pudieron cargar los catálogos.');
          const branches: Branch[] = await BranchService.getAll();
          const derivedTypes = uniqueBy(
            branches
              .filter((b) => Number.isFinite(b.branch_type_id))
              .map((b) => ({
                branch_type_id: Number(b.branch_type_id!),
                branch_type: b.branch_type?.branch_type ?? `#${b.branch_type_id}`,
              })),
            (x) => x.branch_type_id
          );
          const derivedMunis = uniqueBy(
            branches
              .filter((b) => Number.isFinite(b.municipality_id))
              .map((b) => ({
                municipality_id: Number(b.municipality_id!),
                municipality: b.municipality?.municipality ?? `#${b.municipality_id}`,
              })),
            (x) => x.municipality_id
          );
          setTypes(derivedTypes);
          setMunis(derivedMunis);
        }
      } catch (e: any) {
        setErr(e?.message || 'Error cargando filtros');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const typeOptions = useMemo(
    () => types.map((t) => ({ value: t.branch_type_id, label: t.branch_type })),
    [types]
  );
  const muniOptions = useMemo(
    () => munis.map((m) => ({ value: m.municipality_id, label: m.municipality })),
    [munis]
  );

  if (loading) return <div>Cargando filtros…</div>;
  const isFiltered =
    table.getState().globalFilter || table.getState().columnFilters.length > 0;

  const typesValue = (table.getColumn('branch_type')?.getFilterValue() ?? []) as number[];
  const munisValue = (table.getColumn('municipality')?.getFilterValue() ?? []) as number[];
  const statusValue = String(table.getColumn('status')?.getFilterValue() ?? '');

  return (
    <Box className="mb-4 @container">
      {err && <div className="mb-2 text-sm text-amber-700">{err} — usando catálogo derivado.</div>}

      <Flex gap="3" align="center" justify="between" className="w-full flex-wrap @4xl:flex-nowrap">
        <Flex
          align="center"
          gap="2"
          className="order-4 @lg:grid @lg:grid-cols-3 @4xl:order-2 @4xl:flex @4xl:flex-row"
        >
          <StatusField
            placeholder="Filtrar por estado"
            options={statusOptions}
            value={statusValue}
            onChange={(v) => {
              const next = typeof v === 'object' && v !== null ? (v as any).value : String(v ?? '');
              table.getColumn('status')?.setFilterValue(next);
            }}
            getOptionValue={(o) => o.value}
            dropdownClassName="!z-10 h-auto"
            className="@4xl:w-44"
            getOptionDisplayValue={(opt) => renderStatusChip(opt.value as string)}
            displayValue={(val: string) => renderStatusChip(val)}
          />
          <StatusField
            placeholder="Filtrar por tipo"
            options={typeOptions}
            value={typesValue}
            onChange={(selected) => {
              const arr = Array.isArray(selected) ? selected : [selected];
              const ids = arr
                .map((x: any) => (typeof x === 'object' ? x?.value : x))
                .filter((x: any) => Number.isFinite(Number(x)))
                .map((x: any) => Number(x));
              table.getColumn('branch_type')?.setFilterValue(ids);
            }}
            getOptionValue={(o) => o.value} 
            dropdownClassName="!z-20 w-72 max-h-72 whitespace-normal break-words"
            className="@4xl:w-60"
            getOptionDisplayValue={(opt) => (
              <div className="flex items-center">
                <Badge renderAsDot className="bg-gray-600" />
                <Text className="ms-2">{opt.label as string}</Text>
              </div>
            )}
            displayValue={(selected: number[] | number) =>
              renderMultiDisplay(Array.isArray(selected) ? selected : [Number(selected)], typeOptions)
            }
          />

          <StatusField
            placeholder="Filtrar por municipio"
            options={muniOptions}
            value={munisValue}
            onChange={(selected) => {
              const arr = Array.isArray(selected) ? selected : [selected];
              const ids = arr
                .map((x: any) => (typeof x === 'object' ? x?.value : x))
                .filter((x: any) => Number.isFinite(Number(x)))
                .map((x: any) => Number(x));
              table.getColumn('municipality')?.setFilterValue(ids);
            }}
            getOptionValue={(o) => o.value}
            dropdownClassName="!z-20 w-72 max-h-72 whitespace-normal break-words"
            className="@4xl:w-60"
            getOptionDisplayValue={(opt) => (
              <div className="flex items-center">
                <Badge renderAsDot className="bg-gray-600" />
                <Text className="ms-2">{opt.label as string}</Text>
              </div>
            )}
            displayValue={(selected: number[] | number) =>
              renderMultiDisplay(Array.isArray(selected) ? selected : [Number(selected)], muniOptions)
            }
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

        {/* Búsqueda global */}
        <Input
          type="search"
          clearable
          placeholder="Buscar por nombre, representante…"
          value={table.getState().globalFilter ?? ''}
          onClear={() => table.setGlobalFilter('')}
          onChange={(e) => table.setGlobalFilter(e.target.value)}
          prefix={<PiMagnifyingGlassBold className="size-4" />}
          className="order-3 h-9 w-full @2xl:order-2 @2xl:ms-auto @2xl:h-auto @2xl:max-w-72 @4xl:order-3"
        />
      </Flex>
    </Box>
  );
}
