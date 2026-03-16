 'use client';

import { Text, Button, Input, Textarea, ActionIcon, Select } from 'rizzui';
import { useFieldArray, Controller, useWatch } from 'react-hook-form';
import { useEffect, useState } from 'react';
import { calculateTotalPrice } from '@core/utils/calculate-total-price';
import { PiMinusBold, PiPlusBold, PiTrashBold } from 'react-icons/pi';
import { FormBlockWrapper, renderOptionDisplayValue } from '@/app/shared/invoice/form-utils';
import { SupplyService, Supply } from '@/services/supplyService';
import { StockAverageService } from '@/services/stockAverageService';

// QuantityInput component (unchanged)
function QuantityInput({
  name,
  error,
  onChange,
  value,
  label,
  max,
  readOnly,
  min = 1,
}: {
  name?: string;
  error?: string;
  label?: string;
  onChange?: (value: number) => void;
  value?: number;
  max?: number | null | undefined;
  readOnly?: boolean;
  min?: number;
}) {
  const [localValue, setLocalValue] = useState(value ?? min);

  useEffect(() => {
    setLocalValue(value ?? min);
  }, [value, min]);

  function handleIncrement() {
    if (readOnly) return;
  const newValue = (localValue ?? min) + 1;
    setLocalValue(newValue);
    onChange && onChange(newValue);
  }

  function handleDecrement() {
    if (readOnly) return;
  const newValue = localValue > min ? localValue - 1 : min;
    setLocalValue(newValue);
    onChange && onChange(newValue);
  }

  function handleOnChange(inputValue: number) {
    let newValue = Number(inputValue);
    if (!Number.isFinite(newValue)) newValue = min;
    if (newValue < min) newValue = min;
    setLocalValue(newValue);
    onChange && onChange(newValue);
  }

  return (
    <Input
      label={label}
      type="number"
  min={min}
  max={typeof max === 'number' ? max : undefined}
      name={name}
      value={localValue}
      placeholder="1"
  onChange={(e) => { if (!readOnly) handleOnChange(Number(e.target.value)) }}
      suffix={
        !readOnly ? (
          <>
            <ActionIcon
              title="Decrement"
              size="sm"
              variant="outline"
              className="scale-90 shadow-sm"
              onClick={() => handleDecrement()}
            >
              <PiMinusBold className="h-3.5 w-3.5" strokeWidth={2} />
            </ActionIcon>
            <ActionIcon
              title="Increment"
              size="sm"
              variant="outline"
              className="scale-90 shadow-sm"
              onClick={() => handleIncrement()}
            >
              <PiPlusBold className="h-3.5 w-3.5" strokeWidth={2} />
            </ActionIcon>
          </>
        ) : null
      }
      suffixClassName="flex gap-1 items-center -me-2"
      readOnly={readOnly}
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
  remove,
  clearErrors,
  setError,
  setStockViolation,
  readOnly,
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
  remove: (index: number) => void;
  clearErrors?: (name?: any) => void;
  setError?: (name: any, error: any) => void;
  setStockViolation?: (index: number, v: boolean) => void;
  readOnly?: boolean;
}) {
  const watchedRequired = useWatch({ control, name: `details.${index}.requested_quantity` });
  const watchedAuthorized = useWatch({ control, name: `details.${index}.authorized_quantity` });
  const watchedAvailable = useWatch({ control, name: `details.${index}.available_stock` });

  useEffect(() => {
    if (!manualEdits[field.id]) {
      setValue(`details.${index}.authorized_quantity`, watchedRequired);
    }
  }, [watchedRequired, setValue, index, field.id, manualEdits]);

  // report stock violation when authorized > available
  useEffect(() => {
    try {
      const available = watchedAvailable as number | null | undefined;
      const authorized = watchedAuthorized as number | null | undefined;
      if (available != null && authorized != null) {
        setStockViolation && setStockViolation(index, Number(authorized) > Number(available));
      } else {
        setStockViolation && setStockViolation(index, false);
      }
    } catch (err) {
      // ignore
    }
  }, [watchedAvailable, watchedAuthorized, index, setStockViolation]);

  return (
    <div
      key={field.id}
      className="mb-8 grid grid-cols-1 items-start rounded-lg border border-muted p-4 shadow @md:p-5 @xl:p-6"
    >
      <div className="grid w-full items-start gap-3 @md:grid-cols-2 @lg:gap-4 @xl:gap-4 @2xl:gap-5 @4xl:grid-cols-4">
       <Controller
        name={`details.${index}.supply_code`}
        control={control}
        render={({ field: { name, onChange, value } }) => (
          <Input
            label="Código del insumo"
            placeholder="Ej: SUP-001"
            name={name}
            value={value ?? ''}
            onChange={async (e) => {
              if (readOnly) return;
              const inputValue = e.target.value;
              onChange(inputValue);

              if (!inputValue || inputValue.trim() === '') {
                setValue(`details.${index}.description`, '');
                setValue(`details.${index}.supply_id`, undefined);
                setInvalidCodes((prev) => ({ ...prev, [field.id]: true }));
                return;
              }

              const foundSupply = supplies.find(
                (s) =>
                  s.supply_code?.toLowerCase().trim() ===
                  inputValue.toLowerCase().trim()
              );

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
                } catch (err) {
                  
                }

                const stockLabel = stockValue != null ? ` (Stock disponible: ${stockValue})` : '';
                setValue(`details.${index}.description`, `${baseDesc}${stockLabel}`);
                setValue(`details.${index}.supply_id`, foundSupply.supply_id);
                // store available stock in the detail for validation
                setValue(`details.${index}.available_stock`, stockValue != null ? Number(stockValue) : null);
                setInvalidCodes((prev) => ({ ...prev, [field.id]: false }));
                // clear any form validation error for this supply_id
                try {
                  clearErrors && clearErrors(`details.${index}.supply_id`);
                } catch (err) {
                  // ignore
                }
                // also clear any authorized_quantity error if present
                try {
                  setError && setError(`details.${index}.authorized_quantity`, undefined as any);
                } catch (err) {}
              } else {
                setValue(`details.${index}.description`, '');
                setValue(`details.${index}.supply_id`, undefined);
                setInvalidCodes((prev) => ({ ...prev, [field.id]: true }));
              }
            }}
            error={
              errors?.details?.[index]?.supply_id?.message
                ? errors?.details?.[index]?.supply_id?.message
                : invalidCodes[field.id]
                ? !value || value.trim() === ''
                  ? errors?.details?.[index]?.supply_id?.message
                  : 'El código ingresado no corresponde a ningún insumo'
                : undefined
            }
            className="@md:col-span-2 @xl:col-span-3 @2xl:col-span-1 @4xl:col-span-2"
            readOnly={readOnly}
          />
        )}
      />


                <Controller
                  name={`details.${index}.requested_quantity`}
                  control={control}
                  render={({ field: { name, onChange, value } }) => (
                    <QuantityInput
                      label="Cantidad requerida"
                      name={name}
                      onChange={(val) => onChange(val)}
                      value={value}
                      error={errors?.details?.[index]?.requested_quantity?.message}
                      readOnly={!!readOnly}
                    />
                  )}
                />
                <Controller
                  name={`details.${index}.authorized_quantity`}
                  control={control}
                  render={({ field: { name, onChange, value } }) => {
                    const avail = (watch && watch(`details.${index}.available_stock`)) as number | null | undefined;
                    const max = typeof avail === 'number' ? avail : undefined;
                    const isOver = typeof max === 'number' && value != null && Number(value) > Number(max);
                    // Forzar visualmente el valor 0 si no hay stock
                    const showValue = (avail === null || avail === 0) ? 0 : value;
                    return (
                      <>
                        <QuantityInput
                          label="Cantidad autorizada"
                          name={name}
                          max={max}
                          min={0}
                          onChange={(val) => {
                            onChange(val);
                            setManualEdits((prev) => ({ ...prev, [field.id]: true }));
                            try {
                              const available = (watch && (watch(`details.${index}.available_stock`) as number)) ?? null;
                              if (available != null && Number(val) > Number(available)) {
                                setError && setError(`details.${index}.authorized_quantity`, { type: 'manual', message: 'La cantidad autorizada no puede superar el stock disponible' } as any);
                              } else {
                                // clear the specific error for authorized_quantity
                                clearErrors && clearErrors(`details.${index}.authorized_quantity`);
                              }
                            } catch (err) {
                            }
                          }}
                          value={showValue}
                          error={errors?.details?.[index]?.authorized_quantity?.message}
                          readOnly={avail === null || avail === 0}
                        />
                        {isOver && (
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
        onClick={() => { if (!readOnly) remove(index) }}
        className="-mx-2 -mb-1 ms-auto mt-5 h-auto px-2 py-1 font-semibold"
        disabled={!!readOnly}
      >
        <PiTrashBold className="me-1 h-[18px] w-[18px]" /> Remover
      </Button>
    </div>
  );
}

export function AddSuppliesItem({ watch, register, control, errors, setValue, clearErrors, setError, setStockViolation, readOnly }: any) {
  const { fields, append, remove } = useFieldArray<RequestForm, "details", "id">({
    control,
    name: 'details',
  });

  const [supplies, setSupplies] = useState<Supply[]>([]);
  const [loading, setLoading] = useState(true);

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

  return (
    <FormBlockWrapper
      title={'Insumos requeridos:'}
      description={'Listado de insumos que fueron requeridos por el distrito'}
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
            remove={remove}
            clearErrors={clearErrors}
            setError={setError}
            setStockViolation={setStockViolation}
            readOnly={readOnly}
          />
        ))}

      </div>
    </FormBlockWrapper>
  );
}
