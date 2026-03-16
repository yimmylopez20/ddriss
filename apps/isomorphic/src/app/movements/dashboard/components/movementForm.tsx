'use client';

import { useEffect, useState } from 'react';
import { Controller, SubmitHandler } from 'react-hook-form';
import { z } from 'zod';
import { PiXBold } from 'react-icons/pi';
import { Form } from '@core/ui/form';
import { Box, Button, Input, Select, Title, Badge, Text } from 'rizzui';
import { useModal } from '@/app/shared/modal-views/use-modal-user';
import {
  MovementService,
  type MovementDirection,
  type MovementItem,
  type CreateMovementPayload,
} from '@/services/movementService';
import { MovementTypeService } from '@/services/movementTypeService';
import { BranchService } from '@/services/branchService';
import { SupplyService } from '@/services/supplyService';

import DistrictComboBox from '@/components/inputs/DistrictComboBox';
import SupplyComboBox from '@/components/inputs/SupplyComboBox';

const toInt = (v: unknown): number | undefined => {
  if (v === '' || v === null || typeof v === 'undefined') return undefined;
  const n = Number.parseInt(String(v), 10);
  return Number.isFinite(n) ? n : undefined;
};

const toNumber = (v: unknown): number | undefined => {
  if (v === '' || v === null || typeof v === 'undefined') return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
};

const toYMD = (v?: string): string | undefined => {
  if (!v) return undefined;
  const s = v.trim();
  if (!s) return undefined;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  return s;
};

const baseSchema = z.object({
  movement_direction: z.enum(['Entrada', 'Salida']),
  movement_type_id: z.string().min(1, 'Selecciona un tipo válido.'),
  branch_id: z.string().optional(),
  supply_id: z.string().min(1, 'Selecciona un insumo.'),
  quantity: z.preprocess((v) => toInt(v) ?? 0, z.number().int().positive('La cantidad debe ser mayor que 0.')),

  unit_price: z.preprocess((v) => toNumber(v), z.number().nonnegative().optional()),
  movement_date: z.string().min(1, 'La fecha de movimiento es obligatoria.'),
  observations: z.string().optional(),

  batch_code: z.string().optional(),
  expiration_date: z.string().optional(),
});

const createMovementSchema = z.discriminatedUnion('movement_direction', [
  baseSchema.extend({
    movement_direction: z.literal('Entrada'),
    batch_code: z.string().min(1, 'Código de lote requerido.'),
    expiration_date: z.string().optional(),
  }),
  baseSchema.extend({
    movement_direction: z.literal('Salida'),
  }),
]);

type CreateMovementInput = z.input<typeof createMovementSchema>;
type Option = { value: string; label: string };

export default function MovementCreateModal({
  onCreated,
  onClose,
}: {
  onCreated: (m: MovementItem) => void;
  onClose?: () => void;
}) {
  const { closeModal } = useModal();
  const doClose = onClose ?? closeModal;

  const [types, setTypes] = useState<Option[]>([]);
  const [branches, setBranches] = useState<Option[]>([]);
  const [supplies, setSupplies] = useState<Option[]>([]);
  const [loadingLookups, setLoadingLookups] = useState(true);
  const [generalErr, setGeneralErr] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoadingLookups(true);
        setGeneralErr(null);
        const [t, b, s] = await Promise.all([
          MovementTypeService.list(),
          BranchService.getAll(),
          SupplyService.getAll({ activos: true }),
        ]);
        if (!mounted) return;
        setTypes([{ value: '', label: 'Tipo' }, ...t.map((m: any) => ({ value: String(m.movement_type_id), label: m.movement_type }))]);
        setBranches([{ value: '', label: 'Automática' }, ...b.map((x: any) => ({ value: String(x.branch_id), label: x.branch_name }))]);
        setSupplies([{ value: '', label: 'Seleccione…' }, ...s.map((i: any) => ({ value: String(i.supply_id), label: i.supply_name }))]);
      } catch (e: any) {
        if (!mounted) return;
        setGeneralErr(e?.message || 'Error cargando catálogos.');
      } finally {
        if (mounted) setLoadingLookups(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const resetValues: Partial<CreateMovementInput> = {
    movement_direction: 'Entrada',
    movement_type_id: '',
    branch_id: '',
    supply_id: '',
    quantity: 0,
    unit_price: '',
    movement_date: '',
    observations: '',
    batch_code: '',
    expiration_date: '',
  };

  const onSubmit: SubmitHandler<CreateMovementInput> = async (data, methods?: any) => {
    setGeneralErr(null);

    const parsedPrice =
      typeof (data as any).unit_price === 'number'
        ? (data as any).unit_price
        : typeof (data as any).unit_price === 'string'
        ? toNumber((data as any).unit_price)
        : undefined;

    const rawBranch = toInt(data.branch_id);

    const payload: CreateMovementPayload = {
      movement_direction: data.movement_direction as MovementDirection,
      movement_type_id: Number(data.movement_type_id),
      branch_id: rawBranch ?? 1,
      supply_id: Number(data.supply_id),
      quantity: Number(data.quantity),
      unit_price: parsedPrice,
      movement_date: toYMD(data.movement_date),
      observations: data.observations?.trim() || undefined,
    } as any;

    if (data.movement_direction === 'Entrada') {
      payload.batch_code = data.batch_code?.trim() || undefined;
      payload.expiration_date = toYMD(data.expiration_date);
    }

    // remove undefined/empty fields
    Object.keys(payload).forEach((k) => {
      if (payload[k] === undefined || payload[k] === '') delete (payload as any)[k];
    });

    try {
      const created = await MovementService.create(payload);
      try {
        onCreated && onCreated(created as MovementItem);
      } catch {}
      doClose();
    } catch (err: any) {
      // Try to extract a helpful message from backend ApiResponse
      const serverMsg: string | undefined = err?.response?.data?.message || err?.message;
      const serverErrors = err?.response?.data?.errors;

      // If server returned structured field errors (array with objects), map them to fields
      if (Array.isArray(serverErrors) && serverErrors.length > 0) {
        const firstObj = serverErrors.find((x: any) => x && typeof x === 'object') as
          | Record<string, any>
          | undefined;
        if (firstObj) {
          let foundFieldError = false;
          let focused = false;
          for (const [k, v] of Object.entries(firstObj)) {
            const message = Array.isArray(v) ? v.join(' ') : String(v ?? '');
            if (!message) continue;
            try {
              (methods ?? {}).setError?.(k as any, { type: 'server', message });
              foundFieldError = true;
              try {
                if (!focused && typeof (methods ?? {}).setFocus === 'function') {
                  (methods ?? {}).setFocus?.(k as any);
                  focused = true;
                }
              } catch {}
            } catch {}
          }
          if (foundFieldError) return;
        }
      }

      setGeneralErr(serverMsg || 'No se pudo crear el movimiento.');
    }
  };

  return (
    <div className="fixed inset-0 z-[999]">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-[1px]" onClick={doClose} />

      <div className="absolute inset-x-0 top-6 mx-auto w-[96%] max-w-2xl">
        <Box className="rounded-2xl border border-gray-200/70 bg-white shadow-2xl max-h-[86vh] overflow-y-auto">
          <Form<CreateMovementInput>
            resetValues={resetValues}
            onSubmit={onSubmit}
            validationSchema={createMovementSchema as any}
            className="grid grid-cols-1 gap-6 p-6 @container md:grid-cols-2"
          >
            {({ control, formState: { errors }, watch, setValue }) => {
              const dir = watch('movement_direction') as MovementDirection;
              const branchVal = watch('branch_id');
              const isAutoBranch = (branchVal ?? '') === '';
              const isCentralBranch = (() => {
                const lbl = branches.find((b) => b.value === (branchVal ?? ''))?.label;
                return typeof lbl === 'string' && lbl.trim().toLowerCase() === 'bodega central';
              })();
              const canEditUnitPrice = isAutoBranch || isCentralBranch;

              return (
                <>
                  {/* Header */}
                  <div className="col-span-full sticky top-0 z-10 bg-white pt-1 pb-2 -mt-1 border-b border-gray-200 flex items-center justify-between">
                    <div className="flex items-cOyedes aenter gap-3">
                      <Title as="h4" className="font-semibold">
                        Nuevo movimiento
                      </Title>
                      {dir === 'Salida' ? (
                        <Badge color="info" rounded="pill" className="px-2 py-0.5">
                          Salida
                        </Badge>
                      ) : (
                        <Badge color="success" rounded="pill" className="px-2 py-0.5">
                          Entrada
                        </Badge>
                      )}
                    </div>
                    <Button variant="text" onClick={doClose} className="h-8 w-8 rounded-full p-0">
                      <PiXBold className="h-auto w-5" />
                    </Button>
                  </div>

                  {generalErr && (
                    <div className="col-span-full rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-rose-700">
                      {generalErr}
                    </div>
                  )}

                  {/* Dirección */}
                  <Controller
                    name="movement_direction"
                    control={control}
                    render={({ field: { value, onChange } }) => {
                      const options = [
                        { label: 'Entrada', value: 'Entrada' },
                        { label: 'Salida', value: 'Salida' },
                      ];
                      const selected = options.find((o) => o.value === value) ?? null;
                      return (
                        <Select
                          label="Dirección"
                          options={options}
                          value={selected}
                          onChange={(opt: any) => {
                            onChange(opt?.value);
                            // clear movement type when direction changes so invalid types are not kept
                            try {
                              setValue('movement_type_id', '');
                            } catch {}
                          }}
                          placeholder="Seleccione…"
                        />
                      );
                    }}
                  />

                  {/* Tipo */}
                  <Controller
                    name="movement_type_id"
                    control={control}
                    render={({ field: { value, onChange } }) => {
                      // keep the empty/base option first
                      const baseOption = types.find((o) => o.value === '') ? types.filter((o) => o.value === '') : [];
                      // filter types by direction label (case-insensitive)
                      const dirOptions = types.filter((t) => {
                        if (!t || !t.label) return false;
                        if (t.value === '') return false; // skip base option
                        const lbl = String(t.label).toLowerCase();
                        if (dir === 'Entrada') {
                          return lbl.includes('entrada') && !lbl.includes('entrada por factura');
                        }
                        if (dir === 'Salida') {
                          return lbl.includes('salida') && !lbl.includes('salida por requisición');
                        }
                        return false;
                      });

                      // fallback: if filtered list is empty, show all types except the base empty option
                      const options = baseOption.concat(dirOptions.length ? dirOptions : types.filter((t) => t.value !== ''));
                      const selected = options.find((o) => o.value === value) ?? null;

                      return (
                        <Select
                          label="Tipo de movimiento *"
                          options={options}
                          value={selected}
                          onChange={(opt: any) => onChange(opt?.value)}
                          placeholder="Tipo"
                          error={errors.movement_type_id?.message as string}
                        />
                      );
                    }}
                  />

                  {/* Sede → DistrictComboBox (reemplazo mínimo) */}
                  <Controller
                    name="branch_id"
                    control={control}
                    render={({ field: { value, onChange } }) => (
                      <div className="flex flex-col gap-1">
                        <label className="text-sm font-medium text-gray-700">Sede</label>
                        <DistrictComboBox
                          value={value ? Number(value) : ''}                 // RHF -> Combo
                          onChange={(id) => onChange(id === '' ? '' : String(id))} // Combo -> RHF
                          activos
                          placeholder="Automática"
                          className="w-full"
                        />
                      </div>
                    )}
                  />

                  {/* Insumo → SupplyComboBox (reemplazo mínimo) */}
                  <Controller
                    name="supply_id"
                    control={control}
                    render={({ field: { value, onChange } }) => (
                      <div className="flex flex-col gap-1">
                        <label className="text-sm font-medium text-gray-700">Insumo *</label>
                        <SupplyComboBox
                          value={value ? Number(value) : ''}                 // RHF -> Combo
                          onChange={(id) => onChange(id === '' ? '' : String(id))} // Combo -> RHF
                          activos
                          placeholder="Seleccione…"
                          className="w-full"
                        />
                        {errors.supply_id?.message && (
                          <Text className="text-[12px] text-rose-600">{errors.supply_id.message as string}</Text>
                        )}
                      </div>
                    )}
                  />

                  {/* Cantidad */}
                  <Controller
                    name="quantity"
                    control={control}
                    render={({ field: { value, onChange } }) => (
                      <Input
                        type="number"
                        label="Cantidad *"
                        value={String(value ?? '')}
                        onChange={(e) => onChange(toInt(e.target.value) ?? 0)}
                        error={errors.quantity?.message as string}
                      />
                    )}
                  />

                  {/* Precio unitario  */}
                  {dir === 'Entrada' && (
                    <Controller
                      name="unit_price"
                      control={control}
                      render={({ field: { value, onChange } }) => {
                        const display = value === undefined || value === null ? '' : String(value);

                        const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
                          const raw = e.target.value.replace(',', '.');
                          const ok = /^(\d+)?(\.\d{0,2})?$/.test(raw);
                          if (ok || raw === '') {
                            onChange(raw);
                          }
                        };

                        const handleBlur = () => {
                          if (display === '') return;
                          const n = Number(display);
                          if (Number.isFinite(n)) onChange(n.toFixed(2));
                        };

                        return (
                          <Input
                            type="text"
                            inputMode="decimal"
                            label="Precio unitario"
                            placeholder="0.00"
                            value={display}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            disabled={!canEditUnitPrice}
                            helperText={canEditUnitPrice ? undefined : 'Solo editable cuando la sede es Automática o Bodega Central'}
                            error={errors.unit_price?.message as string}
                          />
                        );
                      }}
                    />
                  )}

                  {/* Fecha */}
                  <Controller
                    name="movement_date"
                    control={control}
                    render={({ field: { value, onChange } }) => (
                      <Input
                        type="date"
                        label="Fecha de movimiento *"
                        value={value ?? ''}
                        onChange={(e) => onChange(e.target.value)}
                        error={errors.movement_date?.message as string}
                      />
                    )}
                  />

                  {/* Solo ENTRADA */}
                  {dir === 'Entrada' && (
                    <>
                      <div className="col-span-full">
                        <Text className="text-[13px] font-semibold text-gray-700">Datos de lote</Text>
                      </div>

                      <Controller
                        name="batch_code"
                        control={control}
                        render={({ field: { value, onChange } }) => (
                          <Input
                            label="Código de lote *"
                            placeholder="BATCH-001"
                            value={value ?? ''}
                            onChange={(e) => onChange(e.target.value)}
                            error={errors.batch_code?.message as string}
                          />
                        )}
                      />

                      <Controller
                        name="expiration_date"
                        control={control}
                        render={({ field: { value, onChange } }) => (
                          <Input
                            type="date"
                            label="Vencimiento"
                            value={value ?? ''}
                            onChange={(e) => onChange(e.target.value)}
                            error={errors.expiration_date?.message as string}
                          />
                        )}
                      />
                    </>
                  )}

                  {/* Footer */}
                  <div className="col-span-full sticky bottom-0 z-10 bg-white pt-3 pb-2 mt-2 border-t border-gray-200 flex items-center justify-end gap-3">
                    <Button variant="outline" onClick={doClose}>
                      Cancelar
                    </Button>
                    <Button type="submit">Guardar</Button>
                  </div>
                </>
              );
            }}
          </Form>
        </Box>
      </div>
    </div>
  );
}
