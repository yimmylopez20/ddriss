'use client';

import { useEffect, useState } from 'react';
import { Box, Button } from 'rizzui';
import type { Table as ReactTableType } from '@tanstack/react-table';

import { SupplyService } from '@/services/supplyService';
import SupplyComboBox from '@/components/inputs/SupplyComboBox';
import type { DemandAverage } from '@/services/demandAverageService';

type Props = {
  table: ReactTableType<DemandAverage>;
};

export default function Filters({ table }: Props) {
  const [supplies, setSupplies] = useState<{ supply_id: number; supply_name: string }[]>([]);

  const supplyFilter = String(table.getColumn('supply')?.getFilterValue() ?? '');
  const isFiltered = table.getState().columnFilters.length > 0;

  useEffect(() => {
    (async () => {
      const sList = await SupplyService.getAll({ activos: true });
      setSupplies(sList.map(s => ({ supply_id: s.supply_id, supply_name: s.supply_name })));
    })();
  }, []);

  return (
    <div className="flex flex-col gap-3 mb-6">
      <Box className="rounded-xl border border-gray-200 bg-white shadow-sm p-5">
        <div className="flex flex-wrap items-end gap-6">
          {/* Insumo — único filtro en esta vista */}
          <div className="basis-0 grow min-w-[18rem]">
            <label className="block text-sm font-medium text-gray-700 mb-1">Insumo</label>
            <SupplyComboBox
              value={
                supplyFilter
                  ? (supplies.find(s => s.supply_name === supplyFilter)?.supply_id ?? '')
                  : ''
              }
              onChange={(nextId) => {
                const name = nextId
                  ? (supplies.find(s => s.supply_id === Number(nextId))?.supply_name ?? '')
                  : '';
                table.getColumn('supply')?.setFilterValue(name);
              }}
              placeholder="Código o nombre…"
              activos={true}
              className="w-full"
              inputClassName="h-9 w-full"
              dropdownClassName="min-w-[22rem] max-w-[34rem]"
              limit={25}
            />
          </div>
        </div>

        {/* Botón limpiar */}
        {isFiltered && (
          <div className="mt-4 flex justify-end">
            <Button
              size="sm"
              variant="outline"
              className="h-9 text-gray-700 border-gray-300 hover:bg-gray-100"
              onClick={() => table.resetColumnFilters()}
            >
              Limpiar filtros
            </Button>
          </div>
        )}
      </Box>
    </div>
  );
}
