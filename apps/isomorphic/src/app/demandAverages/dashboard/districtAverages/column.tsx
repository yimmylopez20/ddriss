'use client';

import { createColumnHelper, type ColumnDef } from '@tanstack/react-table';
import type { DemandAverage } from '@/services/demandAverageService';
import { PiPencilSimpleLine, PiTrashDuotone } from 'react-icons/pi';

const ch = createColumnHelper<DemandAverage>();

export const demandAverageColumns: ColumnDef<DemandAverage, any>[] = [
  ch.accessor(row => row.supply?.supply_name || '—', {
    id: 'supply',
    header: 'Insumo',
    size: 280,
    cell: ({ row }) => (
      <div className="flex flex-col">
        <span className="font-medium">{row.original.supply?.supply_name || '—'}</span>
        <span className="text-xs text-gray-600">{row.original.supply?.supply_code || ''}</span>
      </div>
    ),
    enableSorting: true,
  }),
  ch.accessor(row => Number(row.average), {
    id: 'average',
    header: 'Promedio',
    size: 140,
    cell: ({ getValue }) => Math.round(Number(getValue())),
    enableSorting: true,
  }),
];
