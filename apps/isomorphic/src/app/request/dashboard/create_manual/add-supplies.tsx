'use client';

import { Text, Button, Input, Textarea, ActionIcon, Select } from 'rizzui';
import SupplyComboBox from '@/components/inputs/SupplyComboBox';
import { useFieldArray, Controller, useWatch } from 'react-hook-form';
import { useEffect, useState } from 'react';
import { calculateTotalPrice } from '@core/utils/calculate-total-price';
import { PiMinusBold, PiPlusBold, PiTrashBold } from 'react-icons/pi';
import { FormBlockWrapper, renderOptionDisplayValue } from '@/app/shared/invoice/form-utils';
import { SupplyService, Supply } from '@/services/supplyService';
import { StockAverageService } from '@/services/stockAverageService';
import WarningModal from '@/app/request/dashboard/components/warningModal';

// QuantityInput component
function QuantityInput({
  name,
  error,
  onChange,
  value,
  label,
  max,
  disabled,
  min,
}: {
  name?: string;
  error?: string;
  label?: string;
  onChange?: (value: number) => void;
  value?: number;
  max?: number | null | undefined;
  disabled?: boolean;
  min?: number;
}) {
  const effectiveMin = typeof min === 'number' ? min : 1;
  const [localValue, setLocalValue] = useState(value ?? effectiveMin);

  useEffect(() => {
    setLocalValue(value ?? effectiveMin);
  }, [value, effectiveMin]);


  function handleIncrement() {
    if (disabled) return;
    const base = typeof localValue === 'number' ? localValue : effectiveMin;
    let newValue = base + 1;
    if (typeof max === 'number' && newValue > max) newValue = max;
    setLocalValue(newValue);
    onChange && onChange(newValue);
  }

  function handleDecrement() {
    if (disabled) return;
    const base = typeof localValue === 'number' ? localValue : effectiveMin;
    const newValue = base - 1 >= effectiveMin ? base - 1 : effectiveMin;
    setLocalValue(newValue);
    onChange && onChange(newValue);
  }

  function handleOnChange(inputValue: number) {
    if (disabled) return;
    const parsed = Number(inputValue);
    let newValue = Number.isFinite(parsed) ? parsed : effectiveMin;
    if (newValue < effectiveMin) newValue = effectiveMin;
    if (typeof max === 'number' && newValue > max) newValue = max;
    setLocalValue(newValue);
    onChange && onChange(newValue);
  }

  return (
    <Input
      label={label}
      type="number"
      min={effectiveMin}
      max={typeof max === 'number' ? max : undefined}
      name={name}
      value={localValue}
      placeholder={String(effectiveMin)}
      disabled={disabled}
      onChange={(e) => handleOnChange(Number(e.target.value))}
      suffix={
        <>
          <ActionIcon
            title="Decrement"
            size="sm"
            variant="outline"
            className="scale-90 shadow-sm"
            onClick={() => handleDecrement()}
            disabled={disabled}
          >
            <PiMinusBold className="h-3.5 w-3.5" strokeWidth={2} />
          </ActionIcon>
          <ActionIcon
            title="Increment"
            size="sm"
            variant="outline"
            className="scale-90 shadow-sm"
            onClick={() => handleIncrement()}
            disabled={disabled || (typeof max === 'number' && localValue >= max)}
          >
            <PiPlusBold className="h-3.5 w-3.5" strokeWidth={2} />
          </ActionIcon>
        </>
      }
      suffixClassName="flex gap-1 items-center -me-2"
      error={error}
    />
  );
}

type Detail = {
  supply_id?: number;
  supply_code: string;
  requested_quantity: number;
  authorized_quantity: number;
  description: string;
  available_stock?: number | null;
  // Si tu form usa otro nombre (batch_code, codigo_lote, etc.), igual lo detectamos en runtime
  lot_code?: string;
};

type RequestForm = {
  details: Detail[];
};

function SupplyItem({
  field,
  index,
  control,
  errors,
  setValue,
  watch,
  supplies,
  manualEdits,
  setManualEdits,
  invalidCodes,
  setInvalidCodes,
  onRemove,
  clearErrors,
  setError,
  setStockViolation,
}: {
  field: any;
  index: number;
  control: any;
  errors: any;
  setValue: any;
  watch?: any;
  supplies: Supply[];
  manualEdits: { [key: string]: boolean };
  setManualEdits: React.Dispatch<React.SetStateAction<{ [key: string]: boolean }>>;
  invalidCodes: { [key: string]: boolean };
  setInvalidCodes: React.Dispatch<React.SetStateAction<{ [key: string]: boolean }>>;
  onRemove: (index: number) => void;
  clearErrors?: (name?: any) => void;
  setError?: (name: any, error: any) => void;
  setStockViolation?: (index: number, v: boolean) => void;
}) {
  const watchedRequired = useWatch({ control, name: `details.${index}.requested_quantity` });
  const watchedAuthorized = useWatch({ control, name: `details.${index}.authorized_quantity` });
  const watchedAvailable = useWatch({ control, name: `details.${index}.available_stock` });
  const watchedSupplyId = useWatch({ control, name: `details.${index}.supply_id` });
  const watchedSupplyCode = useWatch({ control, name: `details.${index}.supply_code` });

  // 🔎 Detección automática del campo de lote
  const lot_code   = useWatch({ control, name: `details.${index}.lot_code` });
  const batch_code = useWatch({ control, name: `details.${index}.batch_code` });
  const codigo_lote= useWatch({ control, name: `details.${index}.codigo_lote` });
  const lote       = useWatch({ control, name: `details.${index}.lote` });
  const lotId      = useWatch({ control, name: `details.${index}.lotId` });

  // Elige el primero que exista (puede ser undefined si el form no lo tiene)
  const lotValue = [lot_code, batch_code, codigo_lote, lote, lotId].find(
    (v) => v !== undefined
  );

  const lotFieldExists = lotValue !== undefined;
  // Si no hay campo de lote, permitimos mostrar avisos igualmente; si existe, exigimos valor
  const hasLotCode = lotFieldExists ? Boolean(String(lotValue ?? '').trim()) : true;

  // Bandera para saber si ya se resolvió la consulta de stock
  const [stockChecked, setStockChecked] = useState(false);

  // Cuando tengamos supply y valor de stock, marcamos la consulta como finalizada
  useEffect(() => {
    const code = (watchedSupplyCode ?? '').toString().trim();
    if ((watchedSupplyId || code !== '') && watchedAvailable != null) {
      setStockChecked(true);
    }
    if (!watchedSupplyId && code === '') {
      setStockChecked(false);
    }
  }, [watchedAvailable, watchedSupplyId, watchedSupplyCode]);


  // Eliminada la sincronización automática de autorizada = requerida

  // report stock violation when authorized > available (o sin stock)
  useEffect(() => {
    try {
      const available = watchedAvailable as number | null | undefined;
      const authorized = watchedAuthorized as number | null | undefined;
      if (available != null && authorized != null) {
        const noStock = Number(available) <= 0;
        setStockViolation && setStockViolation(index, noStock || Number(authorized) > Number(available));
      } else {
        setStockViolation && setStockViolation(index, false);
      }
    } catch {}
  }, [watchedAvailable, watchedAuthorized, index, setStockViolation]);

  return (
    <div
      key={field.id}
      className="mb-8 grid grid-cols-1 items-start rounded-lg border border-muted p-4 shadow @md:p-5 @xl:p-6"
    >
      <div className="grid w-full items-start gap-3 @md:grid-cols-2 @lg:gap-4 @xl:grid-cols-3 @2xl:gap-5 @4xl:grid-cols-4">
        <Controller
          name={`details.${index}.supply_id`}
          control={control}
          rules={{ required: 'Selecciona un insumo' }}
          render={({ field: { onChange, value } }) => (
            <div className="flex flex-col gap-1 @md:col-span-2 @xl:col-span-3 @2xl:col-span-1 @4xl:col-span-2">
              <label className="text-sm font-medium text-gray-700">Insumo *</label>
              <SupplyComboBox
                value={value ? Number(value) : ''}
                onChange={async (id) => {
                  onChange(id);
                  // Buscar el insumo seleccionado
                  const foundSupply = supplies.find((s) => s.supply_id === id);
                  if (foundSupply) {
                    const baseDesc = `${foundSupply.supply_name} - ${foundSupply.supply_description || ''}`;
                    let stockValue =
                      (foundSupply as any).stock ??
                      (foundSupply as any).currentStock ??
                      (foundSupply as any).stock_quantity ??
                      (foundSupply as any).existence ??
                      null;
                    try {
                      const rows = await StockAverageService.getReportFiltered({ supply_id: foundSupply.supply_id });
                      if (Array.isArray(rows) && rows.length > 0) {
                        const r = rows[0] as any;
                        const remote = r.existence ?? r.stock_quantity ?? r.stock ?? r.currentStock ?? null;
                        if (remote != null) stockValue = remote;
                      }
                    } catch (err) {}
                    const numericStock = Number(stockValue);
                    const safeStock = Number.isFinite(numericStock) ? numericStock : 0;
                    const noStock = safeStock <= 0;
                    const stockLabel = noStock
                      ? ` (SIN STOCK)`
                      : ` (Stock disponible: ${safeStock})`;
                    setValue(`details.${index}.description`, `${baseDesc}${stockLabel}`);
                    setValue(`details.${index}.supply_code`, foundSupply.supply_code ?? '');
                    setValue(`details.${index}.available_stock`, safeStock);
                    setInvalidCodes((prev) => ({ ...prev, [field.id]: false }));
                    try { clearErrors && clearErrors(`details.${index}.supply_id`); } catch {}
                    setStockChecked(true);
                    if (noStock) {
                      setValue(`details.${index}.authorized_quantity`, 0);
                      if (hasLotCode) {
                        try {
                          setError &&
                            setError(`details.${index}.authorized_quantity`, {
                              type: 'manual',
                              message: 'No hay stock disponible para este insumo',
                            } as any);
                        } catch {}
                      } else {
                        try { clearErrors && clearErrors(`details.${index}.authorized_quantity`); } catch {}
                      }
                    } else {
                      try { clearErrors && clearErrors(`details.${index}.authorized_quantity`); } catch {}
                    }
                  } else {
                    setValue(`details.${index}.description`, '');
                    setValue(`details.${index}.supply_code`, '');
                    setValue(`details.${index}.available_stock`, null);
                    setInvalidCodes((prev) => ({ ...prev, [field.id]: true }));
                    setStockChecked(false);
                  }
                }}
                activos
                placeholder="Buscar insumo…"
                className="w-full"
                dropdownClassName="max-h-64"
              />
              {errors?.details?.[index]?.supply_id?.message && (
                <Text className="text-[12px] text-rose-600">{errors.details[index].supply_id.message}</Text>
              )}
            </div>
          )}
        />

        <Controller
          name={`details.${index}.requested_quantity`}
          control={control}
          defaultValue={field.requested_quantity}
          render={({ field: { name, onChange, value } }) => {
            // La cantidad requerida debe ser siempre editable y sin límite de stock
            return (
              <QuantityInput
                label="Cantidad requerida"
                name={name}
                onChange={(val) => onChange(val)}
                value={value}
                error={errors?.details?.[index]?.requested_quantity?.message}
                disabled={false}
                // No pasar max
              />
            );
          }}
        />

        <Controller
          name={`details.${index}.authorized_quantity`}
          control={control}
          defaultValue={field.authorized_quantity}
          render={({ field: { name, onChange, value } }) => {
            const avail = (watch && watch(`details.${index}.available_stock`)) as number | null | undefined;
            const max = typeof avail === 'number' ? avail : undefined;
            const noStock = (avail ?? 0) <= 0;
            const isOver = typeof max === 'number' && value != null && Number(value) > Number(max);
            const supplyId = watchedSupplyId;
            const supplyCode = (watchedSupplyCode ?? '').toString().trim();
            const effectiveNoStock = stockChecked && (supplyId || supplyCode !== '') && noStock;

            return (
              <>
                <QuantityInput
                  label="Cantidad autorizada"
                  name={name}
                  max={max}
                  min={0}
                  disabled={effectiveNoStock}
                  onChange={(val) => {
                    onChange(val);
                    setManualEdits((prev) => ({ ...prev, [field.id]: true }));
                    try {
                      const available = (watch && (watch(`details.${index}.available_stock`) as number)) ?? null;
                      if (available != null && Number(val) > Number(available)) {
                        setError && setError(`details.${index}.authorized_quantity`, { type: 'manual', message: 'La cantidad autorizada no puede superar el stock disponible' } as any);
                      } else {
                        clearErrors && clearErrors(`details.${index}.authorized_quantity`);
                      }
                    } catch {}
                  }}
                  value={value}
                  // Solo muestra el error si hay lote y no hay stock
                  error={
                    effectiveNoStock && hasLotCode
                      ? 'No hay stock disponible para este insumo'
                      : errors?.details?.[index]?.authorized_quantity?.message
                  }
                />

                {/* Aviso visual en 1 sola línea y solo si ya hay lote */}
                {effectiveNoStock && hasLotCode && (
                  <Text
                    className="mt-2 text-sm font-medium text-red-600 whitespace-nowrap"
                    aria-live="polite"
                  >
                    Este insumo no tiene stock.
                  </Text>
                )}

                {!noStock && isOver && (
                  <Text className="mt-2 text-sm text-red-600" aria-live="polite">
                    La cantidad autorizada supera el stock disponible ({max}).
                  </Text>
                )}
              </>
            );
          }}
        />

        <Controller
          name={`details.${index}.description`}
          control={control}
          defaultValue={field.description}
          render={({ field: { value } }) => (
            <Textarea
              label="Insumo solicitado"
              placeholder="Nombre y descripción del insumo"
              value={value ?? ''}
              readOnly
              error={errors?.details?.[index]?.description?.message}
              className="row-start-2 @md:col-span-2 @xl:col-span-3 @xl:row-start-2 @4xl:col-span-4"
              textareaClassName="h-20"
            />
          )}
        />
      </div>
      <Button
        variant="text"
        color="danger"
        onClick={() => onRemove(index)}
        className="-mx-2 -mb-1 ms-auto mt-5 h-auto px-2 py-1 font-semibold"
      >
        <PiTrashBold className="me-1 h-[18px] w-[18px]" /> Remover
      </Button>
    </div>
  );
}

export function AddSuppliesItem({ watch, register, control, errors, setValue, clearErrors, setError, setStockViolation }: any) {
  const { fields, append, remove } = useFieldArray<RequestForm, "details", "id">({
    control,
    name: 'details',
  });

  const [supplies, setSupplies] = useState<Supply[]>([]);
  const [loading, setLoading] = useState(true);
  const [warnOpen, setWarnOpen] = useState(false);
  const [warnMessage, setWarnMessage] = useState('Debes ingresar un insumo válido (incluye el Código del lote si aplica) antes de agregar otro.');

  useEffect(() => {
    (async () => {
      try {
        const data = await SupplyService.getAll({ activos: true });
        setSupplies(data);
      } catch (err) {
        console.error('Error al cargar supplies:', err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const [manualEdits, setManualEdits] = useState<{ [key: string]: boolean }>({});
  const [invalidCodes, setInvalidCodes] = useState<{ [key: string]: boolean }>({});

  const handleRemove = (idx: number, fieldId: string) => {
    setManualEdits((prev) => {
      const next = { ...prev };
      delete next[fieldId];
      return next;
    });

    setInvalidCodes((prev) => { 
      const next = { ...prev };
      delete next[fieldId];
      return next;
    });

    try {
      setStockViolation && setStockViolation(idx, false);
    } catch {}

    remove(idx);
  };

  return (
    <FormBlockWrapper
      title={'Insumos requeridos:'}
      description={'Añadir uno o varios insumos'}
      className="pt-7 @2xl:pt-9 @3xl:pt-11"
    >
      <div className="col-span-2 @container">
        {fields.map((field: any, index) => (
          <SupplyItem
            key={field.id}
            field={field}
            index={index}
            control={control}
            errors={errors}
            setValue={setValue}
            watch={watch}
            supplies={supplies}
            manualEdits={manualEdits}
            setManualEdits={setManualEdits}
            invalidCodes={invalidCodes}
            setInvalidCodes={setInvalidCodes}
            onRemove={(itemIdx: number) => handleRemove(itemIdx, field.id)}
            clearErrors={clearErrors}
            setError={setError}
            setStockViolation={setStockViolation}
          />
        ))}

        <div className="flex w-full flex-col items-start justify-between @4xl:flex-row @4xl:pt-6">
          <Button
            onClick={() => {
              // Validar solo que el insumo sea válido antes de agregar uno nuevo
              if (fields.length > 0) {
                let hasInvalid = false;
                let invalidMessage = '';
                for (let i = 0; i < fields.length; i++) {
                  const supplyId = watch(`details.${i}.supply_id`);
                  const code = (watch(`details.${i}.supply_code`) || '').trim();
                  if (!supplyId || supplyId <= 0 || code === '') {
                    hasInvalid = true;
                    invalidMessage = 'Debes ingresar un insumo válido en todos los renglones antes de agregar otro.';
                    break;
                  }
                }
                if (hasInvalid) {
                  setWarnMessage(invalidMessage);
                  setWarnOpen(true);
                  return;
                }
              }
              // Si todo es válido, agregar nuevo ítem
              append({
                supply_id: undefined,
                supply_code: '',
                requested_quantity: 1,
                authorized_quantity: 1,
                description: '',
                available_stock: null,
                lot_code: '',
              } as any);
            }}
            variant="flat"
            className="-mt-2 mb-7 w-full @4xl:mb-0 @4xl:mt-0 @4xl:w-auto"
          >
            <PiPlusBold className="me-1.5 h-4 w-4" /> Añadir
          </Button>
          <WarningModal
            open={warnOpen}
            onClose={() => setWarnOpen(false)}
            title="Completa el insumo"
            message={warnMessage}
            acceptText="Entendido"
            overlayClass="bg-black/50 backdrop-blur-sm"
            backdropBlur="none"
          />
        </div>
      </div>
    </FormBlockWrapper>
  );
}
