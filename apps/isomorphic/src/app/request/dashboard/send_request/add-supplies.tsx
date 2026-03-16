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
// QuantityInput component (unchanged)
function QuantityInput({
  name,
  error,
  onChange,
  value,
  label,
  max,
  min = 1,
  disabled = false,
}: {
  name?: string;
  error?: string;
  label?: string;
  onChange?: (value: number) => void;
  value?: number;
  max?: number | null | undefined;
  min?: number;
  disabled?: boolean;
}) {
  const [localValue, setLocalValue] = useState<number>(
    typeof value === 'number' ? value : min
  );

  useEffect(() => {
    setLocalValue(typeof value === 'number' ? value : min);
  }, [value, min]);

  function handleIncrement() {
    const newValue = (localValue ?? min) + 1;
    setLocalValue(newValue);
    onChange && onChange(newValue);
  }

  function handleDecrement() {
    const newValue = localValue > min ? localValue - 1 : min;
    setLocalValue(newValue);
    onChange && onChange(newValue);
  }

  function handleOnChange(inputValue: number) {
    let newValue = Number(inputValue) >= min ? Number(inputValue) : min;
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
      placeholder={String(min)}
      onChange={(e) => handleOnChange(Number(e.target.value))}
      suffix={
        <>
          <ActionIcon
            title="Decrement"
            size="sm"
            variant="outline"
            className="scale-90 shadow-sm"
            onClick={() => !disabled && handleDecrement()}
            disabled={disabled}
          >
            <PiMinusBold className="h-3.5 w-3.5" strokeWidth={2} />
          </ActionIcon>
          <ActionIcon
            title="Increment"
            size="sm"
            variant="outline"
            className="scale-90 shadow-sm"
            onClick={() => !disabled && handleIncrement()}
            disabled={disabled}
          >
            <PiPlusBold className="h-3.5 w-3.5" strokeWidth={2} />
          </ActionIcon>
        </>
      }
      suffixClassName="flex gap-1 items-center -me-2"
      error={error}
      disabled={disabled}
    />
  );
}

type Detail = {
  supply_id?: number;
  supply_code: string;
  requested_quantity: number;
  authorized_quantity: number;
  description: string;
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
}) {
  const watchedRequired = useWatch({ control, name: `details.${index}.requested_quantity` });
  const watchedAuthorized = useWatch({ control, name: `details.${index}.authorized_quantity` });
  const watchedSupplyId = useWatch({ control, name: `details.${index}.supply_id` });

  const [stock, setStock] = useState<number | null>(null);

  // Solo forzar authorized_quantity a 0 si no hay stock, y solo si el valor realmente cambia
  useEffect(() => {
    if (stock === 0 || stock === null || stock === undefined) {
      // Solo actualizar si el valor actual es distinto de 0
      if (watchedAuthorized !== 0) {
        setValue(`details.${index}.authorized_quantity`, 0);
      }
      if (manualEdits[field.id] !== false) {
        setManualEdits((prev) => ({ ...prev, [field.id]: false }));
      }
    }
    // No sincronizar authorized_quantity con requested_quantity automáticamente
  }, [stock, setValue, index, field.id, setManualEdits, watchedAuthorized, manualEdits]);
  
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
                  const foundSupply = supplies.find((s) => s.supply_id === id);
                  if (foundSupply) {
                    const baseDesc = `${foundSupply.supply_name} - ${foundSupply.supply_description || ''}`;
                    setValue(`details.${index}.description`, baseDesc);
                    setValue(`details.${index}.supply_code`, foundSupply.supply_code ?? '');

                    // intentar obtener stock desde el propio objeto o desde StockAverageService
                    let stockValue = (foundSupply as any).stock ?? (foundSupply as any).currentStock ?? (foundSupply as any).stock_quantity ?? (foundSupply as any).existence ?? null;
                    try {
                      const rows = await StockAverageService.getReportFiltered({ supply_id: foundSupply.supply_id });
                      if (Array.isArray(rows) && rows.length > 0) {
                        const r = rows[0] as any;
                        const remote = r.existence ?? r.stock_quantity ?? r.stock ?? r.currentStock ?? null;
                        if (remote != null) stockValue = remote;
                      }
                    } catch (err) {
                      // ignore
                    }

                    const currentReq = (watch && typeof watch === 'function') ? watch(`details.${index}.requested_quantity`) : undefined;
                    const authVal = stockValue === null || stockValue === 0 ? 0 : (currentReq ?? 1);
                    setValue(`details.${index}.authorized_quantity`, authVal);
                    setStock(stockValue);

                    setInvalidCodes((prev) => ({ ...prev, [field.id]: false }));
                    try { clearErrors && clearErrors(`details.${index}.supply_id`); } catch {}
                  } else {
                    setValue(`details.${index}.description`, '');
                    setValue(`details.${index}.supply_code`, '');
                    setValue(`details.${index}.authorized_quantity`, 0);
                    setStock(null);
                    setInvalidCodes((prev) => ({ ...prev, [field.id]: true }));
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
          render={({ field: { name, onChange, value } }) => (
            <QuantityInput
              label="Cantidad requerida"
              name={name}
              onChange={(val) => onChange(val)}
              value={value}
              error={errors?.details?.[index]?.requested_quantity?.message}
            />
          )}
        />
        {/* No mostrar ni pedir cantidad autorizada en este flujo */}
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
        onClick={() => remove(index)}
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
            remove={remove}
            clearErrors={clearErrors}
            setError={setError}
            setStockViolation={setStockViolation}
          />
        ))}

        <div className="flex w-full flex-col items-start justify-between @4xl:flex-row @4xl:pt-6">
          <Button
            onClick={() => {
              if (fields.length > 0) {
                const lastIndex = fields.length - 1;
                const lastSupplyId = watch(`details.${lastIndex}.supply_id`);
                const lastCode = (watch(`details.${lastIndex}.supply_code`) || '').trim();

                if (!lastSupplyId || lastSupplyId <= 0 || lastCode === '') {
                  setWarnOpen(true);
                  return;
                }
              }

              append({
                supply_id: undefined,
                supply_code: '',
                requested_quantity: 1,
                authorized_quantity: 1,
                description: '',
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
            message="Debes ingresar un insumo válido antes de agregar otro."
            acceptText="Entendido"
            overlayClass="bg-black/50 backdrop-blur-sm"
            backdropBlur="none"
            />
        </div>
      </div>
    </FormBlockWrapper>
  );
}