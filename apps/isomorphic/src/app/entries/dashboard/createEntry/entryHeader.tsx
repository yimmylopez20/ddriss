'use client';

import { Controller, useFormContext } from 'react-hook-form';
import { Input, Select } from 'rizzui';
import cn from '@core/utils/class-names';
import FormGroup from '@/app/shared/form-group';
import { useEffect, useState } from 'react';
import { BranchService } from '@/services/branchService';
import { useAuth } from '@/contexts/AuthContext';
import type { EntryFormValues } from './entryForm';
import DistrictComboBox from '@/components/inputs/DistrictComboBox';

type Branch = { branch_id: number; branch_name: string };

export default function EntryHeader({ className }: { className?: string }) {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<EntryFormValues>();

  const { user } = useAuth();
  const role = (user as any)?.role_name as string | undefined;
  const isEncargado = role === 'Encargado de bodega';

  const [branches, setBranches] = useState<Branch[]>([]);
  const [loadingBranches, setLoadingBranches] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        setLoadingBranches(true);
        const list = await BranchService.getAllFiltered({ activos: true });
        setBranches(list || []);
      } finally {
        setLoadingBranches(false);
      }
    })();
  }, []);

  return (
    <FormGroup
      title="Resumen"
      description="Completa la información general de la entrada."
      className={cn(className)}
    >
      <Input
        label="Fecha *"
        type="date"
        {...register('entry_date', { required: 'La fecha es requerida' })}
        error={errors.entry_date?.message}
      />

      <Input
        label="Documento de referencia *"
        placeholder="FACT-001, OC-2025-09, etc."
        {...register('reference_document', {
          required: 'El documento de referencia es requerido',
        })}
        error={errors.reference_document?.message}
      />

      {!isEncargado && (
        <Controller
          name="branch_id"
          control={control}
          rules={{
            validate: (v) => (v === 0 || (Number.isInteger(v) && v > 0)) || 'Sede inválida',
          }}
          render={({ field: { onChange, value } }) => (
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">Sede (opcional)</label>
              <DistrictComboBox
                value={value ? Number(value) : ''}           
                onChange={(id) => onChange(id === '' ? 0 : Number(id))} 
                activos
                placeholder="— Usar sede por defecto del usuario —"
                className="w-full"
                dropdownClassName="max-h-64"
              />
              {errors.branch_id?.message && (
                <span className="text-[12px] text-rose-600">{errors.branch_id.message as string}</span>
              )}
            </div>
          )}
        />
      )}
    </FormGroup>
  );
}
