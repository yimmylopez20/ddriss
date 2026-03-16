'use client';

import { useEffect, useState } from 'react';
import { Select } from 'rizzui';
import { BranchType, BranchTypeService } from '@/services/branchTypeService'; 

type Option = { value: number | ''; label: string };

export default function BranchTypeComboBox({
  value,
  onChange,
  placeholder = 'Tipo de sede',
  className = '',
  dropdownClassName = '',
  showAllOption = true,
  onlyActive = true,
}: {
  value?: number | '';
  onChange: (id: number | '') => void;
  placeholder?: string;
  className?: string;
  dropdownClassName?: string;
  showAllOption?: boolean;
  onlyActive?: boolean;
}) {
  const [loading, setLoading] = useState(false);
  const [options, setOptions] = useState<Option[]>([]);

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      try {
        const types: BranchType[] = onlyActive
          ? await BranchTypeService.getAllActive()
          : await BranchTypeService.getAll();

        const allOption: Option[] = showAllOption
          ? [{ value: '' as const, label: 'Todos los tipos' }]
          : [];

        const mappedTypes: Option[] = types.map((t) => ({
          value: t.branch_type_id,
          label: t.branch_type,
        }));

        const mapped: Option[] = [...allOption, ...mappedTypes];

        if (alive) setOptions(mapped);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [onlyActive, showAllOption]);

  return (
    <div className={`relative ${className}`}>
      {loading && (
        <div className="absolute right-2 top-2 text-xs text-gray-500">Cargando…</div>
      )}

      <Select
        value={value ?? ''}
        onChange={(v) => onChange((v as number | '') ?? '')}
        options={options}
        placeholder={placeholder}
        className="w-full"
        dropdownClassName={dropdownClassName}
        displayValue={(v) => options.find((o) => o.value === v)?.label ?? ''}
        getOptionValue={(o) => o.value}
        getOptionDisplayValue={(o) => o.label}
      />
    </div>
  );
}
