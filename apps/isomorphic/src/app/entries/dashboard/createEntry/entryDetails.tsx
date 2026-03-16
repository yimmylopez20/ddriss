'use client';

import { Controller, useFieldArray, useFormContext, useWatch } from 'react-hook-form';
import { Badge, Button, Grid, Input, Select, Text } from 'rizzui';
import cn from '@core/utils/class-names';
import FormGroup from '@/app/shared/form-group';
import { PiPlusBold, PiTrashDuotone } from 'react-icons/pi';
import { useEffect, useMemo, useState } from 'react';
import { SupplyService, type Supply } from '@/services/supplyService';
import type { EntryFormValues } from './entryForm';
import { useAuth } from '@/contexts/AuthContext';
import SupplyComboBox from '@/components/inputs/SupplyComboBox';

const money = (n: number) => (Number.isFinite(n) ? n.toFixed(2) : '0.00');

/* ---------- Fila hija: evita hooks en el .map() del padre ---------- */
function EntryDetailRow({
  index,
  supplies,
  loadingSupplies,
  onRemove,
  canRemove,
  showPrice,
}: {
  index: number;
  supplies: Supply[];
  loadingSupplies: boolean;
  onRemove: () => void;
  canRemove: boolean;
  showPrice: boolean;
}) {
  const {
    control,
    formState: { errors },
  } = useFormContext<EntryFormValues>();

  // Observa cantidad y precio de ESTA fila
  const qty = useWatch({ control, name: `details.${index}.unit_quantity` as const });
  const price = useWatch({ control, name: `details.${index}.entry_price` as const });

  const subtotal = useMemo(() => {
    const q = Number(qty ?? 0);
    const p = Number(price ?? 0);
    return Number.isFinite(q) && Number.isFinite(p) ? q * p : 0;
  }, [qty, price]);

  const err = (name: string) =>
    (errors as any)?.details?.[index]?.[name]?.message as string;

  const isBusy = loadingSupplies;
  const opts = isBusy
    ? [{ value: 0, label: 'Cargando…' }]
    : [
        { value: 0, label: '— Selecciona —' },
        ...supplies.map((s) => ({
          value: s.supply_id,
          label: `${s.supply_name} (${s.supply_code})`,
        })),
      ];

  return (
    <div className="rounded-md border border-gray-200/70 p-3">
      <Grid columns={'12' as const} className="gap-3">
      {/* Insumo */}
      <div className="col-span-12 md:col-span-4">
        <Controller
          name={`details.${index}.supply_id`}
          control={control}
          rules={{
            validate: (v) => (Number(v) > 0 ? true : 'Selecciona un insumo'),
          }}
          render={({ field: { onChange, value } }) => (
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">Insumo *</label>
              <SupplyComboBox
                value={value ? Number(value) : ''}                 
                onChange={(id) => onChange(id === '' ? 0 : Number(id))}
                activos
                placeholder="Buscar insumo…"
                className="w-full"
                dropdownClassName="max-h-64"
              />
              {err('supply_id') && (
                <Text className="text-[12px] text-rose-600">{err('supply_id')}</Text>
              )}
            </div>
          )}
        />
      </div>
        {/* Cantidad */}
        <div className="col-span-6 md:col-span-2">
          <Controller
            name={`details.${index}.unit_quantity`}
            control={control}
            rules={{
              required: 'Cantidad requerida',
              validate: (v) =>
                Number.isInteger(Number(v)) && Number(v) >= 1
                  ? true
                  : 'Debe ser entero ≥ 1',
            }}
            render={({ field }) => (
              <Input
                label="Cantidad *"
                type="number"
                min={1}
                step={1}
                {...field}
                error={err('unit_quantity')}
              />
            )}
          />
        </div>

        {/* Precio */}
        {showPrice && (
          <div className="col-span-6 md:col-span-2">
            <Controller
              name={`details.${index}.entry_price`}
              control={control}
              rules={{
                required: 'Precio requerido',
                validate: (v) =>
                  /^\d+(\.\d{1,2})?$/.test(String(v)) ? true : 'Máx. 2 decimales',
              }}
              render={({ field }) => (
                <Input
                  label="Precio unitario *"
                  type="number"
                  min={0}
                  step="0.01"
                  {...field}
                  error={err('entry_price')}
                />
              )}
            />
          </div>
        )}

        {/* Vence */}
        <div className="col-span-12 md:col-span-2">
          <Controller
            name={`details.${index}.expiration_date`}
            control={control}
            rules={{
              validate: (v) => (!v || !isNaN(Date.parse(v))) || 'Fecha inválida',
            }}
            render={({ field }) => (
              <Input
                label="Vence (opcional)"
                type="date"
                {...field}
                error={err('expiration_date')}
              />
            )}
          />
        </div>

        {/* Lote */}
        <div className="col-span-12 md:col-span-2">
          <Controller
            name={`details.${index}.batch_code`}
            control={control}
            rules={{
              required: 'Código requerido',
              validate: (v) =>
                v?.trim()?.length > 0 && v.length <= 150
                  ? true
                  : 'Requerido (máx. 150)',
            }}
            render={({ field }) => (
              <Input
                label="Código de lote *"
                placeholder="Lote-XYZ-2025"
                {...field}
                error={err('batch_code')}
              />
            )}
          />
        </div>
      </Grid>

      <div className="mt-3 flex items-center justify-between">
        <Badge>Subtotal: Q {money(subtotal)}</Badge>
        <Button
          size="sm"
          variant="flat"
          className="bg-gray-200/70"
          onClick={onRemove}
          disabled={!canRemove}
        >
          <PiTrashDuotone className="me-1.5 size-[17px]" /> Quitar
        </Button>
      </div>
    </div>
  );
}

/* --------------------------- Componente padre --------------------------- */
export default function EntryDetails({ className }: { className?: string }) {
  const {
    control,
    formState: { errors },
    watch,
  } = useFormContext<EntryFormValues>();
  const { user } = useAuth();
  const role = (user as any)?.role_name as string | undefined;
  const branch_id = Number((user as any)?.branch_id);
  const isAuxBodegaCentral = role === 'Auxiliar de bodega' && branch_id === 1;
  const isRestricted = role === 'Encargado de bodega' || (role === 'Auxiliar de bodega' && branch_id !== 1);

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'details',
  });

  const [supplies, setSupplies] = useState<Supply[]>([]);
  const [loadingSupplies, setLoadingSupplies] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        setLoadingSupplies(true);
        const list = await SupplyService.getAll({ activos: true });
        setSupplies(list || []);
      } finally {
        setLoadingSupplies(false);
      }
    })();
  }, []);

  return (
    <FormGroup
      title="Insumos"
      description="Agrega uno o varios insumos a esta entrada. Puedes ajustar cantidades, precios y vencimientos."
      className={cn(className)}
    >
      {fields.map((field, index) => (
        <EntryDetailRow
          key={field.id}
          index={index}
          supplies={supplies}
          loadingSupplies={loadingSupplies}
          onRemove={() => remove(index)}
          canRemove={fields.length > 1}
          showPrice={!isRestricted || isAuxBodegaCentral}
        />
      ))}

      <div className="mt-3">
        <Button
          variant="outline"
          onClick={() =>
            append(
              {
                supply_id: 0, // mantener number para consistencia
                unit_quantity: '',
                entry_price: '',
                expiration_date: '',
                batch_code: '',
              },
              { shouldFocus: false } // 👈 evita el salto de scroll
            )
          }
        >
          <PiPlusBold className="me-2 size-[18px]" /> Agregar insumo
        </Button>
      </div>

      <hr className="my-4 border-gray-200" />
      {(errors as any)?.details?.message && (
        <Text className="text-[13px] text-rose-600">
          {(errors as any).details.message}
        </Text>
      )}
    </FormGroup>
  );
}
