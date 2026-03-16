'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { SubmitHandler, Controller } from 'react-hook-form';
import { Form } from '@core/ui/form';
import { Input, Select } from 'rizzui';
import { DatePicker } from '@core/ui/datepicker';
import {
  FormBlockWrapper,
  renderOptionDisplayValue,
} from '@/app/shared/invoice/form-utils';
import FormFooter from './form-footer';
import {
  RequestFormInput,
  requestFormSchema,
} from '@/validators/create-request.schema';
import { RequestService } from '@/services/requestService';
import { BranchService, type Branch } from '@/services/branchService';
import { AddSuppliesItem } from './add-supplies';
import { SupplyService, type Supply } from '@/services/supplyService';
import ConfirmActionModal from '@/app/request/dashboard/components/confirmActionModal';
import ResultModal from '@/app/request/dashboard/components/resultModal';

import BranchEmisoraComboBox from '@/components/inputs/BranchEmisoraComboBox';
import BranchReceptoraComboBox from '@/components/inputs/BranchReceptoraComboBox';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';

const invoiceItems = [{ supply_id: undefined, requested_quantity: 1, authorized_quantity: 1 }];
const OVERLAY_SEDES = 'bg-black/50 backdrop-blur-sm';

const ADMIN_REDIRECT_URL = '/requestAdmin/dashboard/tableRequest';
const OTHER_REDIRECT_URL = '/request/dashboard/tableRequest';

export const statusOptions = [
  { value: 'Autorizada', label: 'Autorizada' },
  { value: 'Lista para recoger', label: 'Lista para recoger' },
  { value: 'Completada', label: 'Completada' },
];

function norm(s?: string) {
  return (s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function canSeeDistricts(roleName?: string) {
  const r = norm(roleName);
  const exactWhitelist = ['administrador', 'encargado de bodega central'];
  if (exactWhitelist.includes(r)) return true;
  if (r.includes('administrador')) return true;
  if (r.includes('encargado') && r.includes('bodega') && r.includes('central')) return true;
  return false;
}

export default function CreateRequest({
  id,
  record,
  currentUserBranchId,
}: {
  id?: string;
  record?: RequestFormInput;
  currentUserBranchId?: number;
}) {
  const router = useRouter();
  const { user } = useAuth();
  const isPrivilegedForDistricts = canSeeDistricts(user?.role_name);

  const [reset, setReset] = useState({});
  const [isLoading, setLoading] = useState(false);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [generalErr, setGeneralErr] = useState<string | null>(null);
  const [supplies, setSupplies] = useState<Supply[]>([]);
  const [stockViolations, setStockViolations] = useState<Record<number, boolean>>({});
  const handleSetStockViolation = useCallback((idx: number, v: boolean) => {
    setStockViolations((s) => ({ ...s, [idx]: v }));
  }, []);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [successOpen, setSuccessOpen] = useState(false);
  const [errorOpen, setErrorOpen] = useState<{ open: boolean; msg?: string }>({ open: false });
  const pendingDataRef = useRef<RequestFormInput | null>(null);

  // 👉 guardamos a dónde vamos a ir después del “OK” en el modal de éxito
  const [postSuccessUrl, setPostSuccessUrl] = useState<string>('');

  const [senderMunicipalityId, setSenderMunicipalityId] = useState<number | undefined>(undefined);

  useEffect(() => {
    (async () => {
      try {
        setCatalogLoading(true);
        const sp = await SupplyService.getAll({ activos: true });
        setSupplies(sp);
      } catch (e: any) {
        setGeneralErr(e?.message || 'Error cargando catálogos');
      } finally {
        setCatalogLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    let ignore = false;
    (async () => {
      if (!currentUserBranchId) {
        setSenderMunicipalityId(undefined);
        return;
      }
      try {
        const me: Branch = await BranchService.getById(Number(currentUserBranchId));
        if (!ignore) setSenderMunicipalityId(me?.municipality_id ?? undefined);
      } catch {
        if (!ignore) setSenderMunicipalityId(undefined);
      }
    })();
    return () => { ignore = true; };
  }, [currentUserBranchId]);

  const onSubmit: SubmitHandler<RequestFormInput> = async (data) => {
    if (data.delivery_date === '') data.delivery_date = null;
    // Solo bloquear si hay violaciones de stock en filas con stock > 0
    const details = data.details ?? [];
    let hasRealViolation = false;
    for (let i = 0; i < details.length; i++) {
      const d = details[i];
      let avail = d.hasOwnProperty('available_stock') ? (d.available_stock === null ? null : Number(d.available_stock)) : undefined;
      if (avail !== undefined && avail !== null && avail > 0) {
        if (Number(d.authorized_quantity ?? 0) > Number(avail)) {
          hasRealViolation = true;
          break;
        }
      }
    }
    if (hasRealViolation) {
      setErrorOpen({ open: true, msg: 'Hay cantidades autorizadas que superan el stock disponible.' });
      return;
    }
    pendingDataRef.current = data;
    setConfirmOpen(true);
  };

  const handleConfirmSubmit = async () => {
    const data = pendingDataRef.current;
    if (!data) return;

    // Forzar authorized_quantity a 0 si el stock es null, 0 o undefined
    const adjustedDetails = (data.details ?? []).map((d) => {
      const avail = d.available_stock === undefined
        ? undefined
        : (d.available_stock === null ? null : Number(d.available_stock));
      // Eliminar available_stock del objeto antes de enviar
      const { available_stock, ...rest } = d;
      return {
        ...rest,
        authorized_quantity: (avail === undefined || avail === null || avail === 0) ? 0 : Number(d.authorized_quantity ?? 0),
      };
    });
    const adjustedData = { ...data, details: adjustedDetails };

    try {
      setLoading(true);
      await RequestService.create_manual(adjustedData);
      setConfirmOpen(false);

      // 👇 definimos a dónde ir, pero NO navegamos todavía
      const url = isPrivilegedForDistricts ? ADMIN_REDIRECT_URL : OTHER_REDIRECT_URL;
      setPostSuccessUrl(url);

      // 👇 abrimos modal de éxito; la navegación será con el botón del modal
      setSuccessOpen(true);

      // reseteo del form
      setReset({
        requisition_no: '',
        issue_date: '',
        delivery_date: null,
        status: 'Autorizada',
        details: invoiceItems,
        branch_receiver_id: undefined,
      });
    } catch (error: any) {
      setConfirmOpen(false);
      setErrorOpen({ open: true, msg: error?.message || 'Error al crear la solicitud.' });
    } finally {
      setLoading(false);
      pendingDataRef.current = null;
    }
  };

  const newItems = record?.details
    ? record.details.map((item) => ({ ...item }))
    : invoiceItems;

  const DEBUG_FORM = false;

  return (
    <>
      <Form<RequestFormInput>
        validationSchema={DEBUG_FORM ? undefined : (requestFormSchema as any)}
        resetValues={reset}
        onSubmit={onSubmit}
        useFormProps={{
          defaultValues: {
            ...record,
            requisition_no: '',
            issue_date: new Date().toString(),
            status: 'Autorizada',
            details: newItems,
            branch_receiver_id: undefined,
          },
        }}
        className="flex flex-grow flex-col @container [&_label]:font-medium"
      >
        {({ register, control, watch, formState: { errors }, setValue, setError, clearErrors }) => {
          const watchedStatus = watch('status');

          return (
            <>
              <div className="flex-grow pb-10">
                <div className="grid grid-cols-1 gap-8 divide-y divide-dashed divide-gray-200 @2xl:gap-10 @3xl:gap-12">
                  <FormBlockWrapper
                    title="Datos de la requisición:"
                    description="Datos generales del documento"
                    className="pt-7 @2xl:pt-9 @3xl:pt-11"
                  >
                    <div className="col-span-2 grid grid-cols-1 items-baseline gap-5 @lg:grid-cols-2 @5xl:grid-cols-4">
                      <Input
                        label="Número de requisición"
                        placeholder="Ingrese el número de requisición"
                        {...register('requisition_no')}
                        error={errors.requisition_no?.message}
                      />
                      <div className="[&>.react-datepicker-wrapper]:w-full">
                        <Controller
                          name="issue_date"
                          control={control}
                          render={({ field: { value, onChange } }) => (
                            <DatePicker
                              inputProps={{
                                label: 'Fecha de requisición',
                                error: errors?.issue_date?.message,
                              }}
                              placeholderText="Seleccionar fecha"
                              selected={value ? new Date(String(value)) : null}
                              onChange={(d: Date | null) => onChange(d ? d.toString() : '')}
                            />
                          )}
                        />
                      </div>
                      <div className="[&>.react-datepicker-wrapper]:w-full">
                        <Controller
                          name="delivery_date"
                          control={control}
                          render={({ field: { value, onChange } }) => (
                            <DatePicker
                              inputProps={{
                                label: 'Fecha de entrega',
                                error: errors?.delivery_date?.message,
                              }}
                              placeholderText="Seleccionar fecha"
                              selected={value ? new Date(String(value)) : null}
                              onChange={(d: Date | null) => onChange(d ? d.toString() : '')}
                              disabled={watchedStatus !== 'Completada'}
                            />
                          )}
                        />
                      </div>

                      <Controller
                        name="status"
                        control={control}
                        render={({ field: { name, onChange, value } }) => (
                          <Select
                            dropdownClassName="!z-10 h-auto"
                            inPortal={false}
                            options={statusOptions}
                            value={value}
                            onChange={(selected) => {
                              onChange(selected);
                              if (selected !== 'Completada') {
                                setValue('delivery_date', '');
                                clearErrors('delivery_date');
                              }
                            }}
                            name={name}
                            label="Estado"
                            error={errors?.status?.message}
                            getOptionValue={(option) => option.value}
                            getOptionDisplayValue={(option) =>
                              renderOptionDisplayValue(option.value as string)
                            }
                            displayValue={(selected: string) =>
                              renderOptionDisplayValue(selected)
                            }
                          />
                        )}
                      />
                    </div>
                  </FormBlockWrapper>

                  <FormBlockWrapper
                    title="Solicitud hecha en:"
                    description="Distrito o servicio desde el que se hizo la solicitud"
                  >
                    <Controller
                      name="branch_receiver_id"
                      control={control}
                      render={({ field: { value, onChange } }) => (
                        <div className="col-span-full md:col-span-1">
                          <label className="mb-1 block text-[13px] font-medium text-gray-900">
                            {isPrivilegedForDistricts ? 'Distrito' : 'Servicio'}
                          </label>

                          {isPrivilegedForDistricts ? (
                            <BranchEmisoraComboBox
                              value={value ? Number(value) : ''}
                              onChange={(id) => onChange((id || undefined) as any)}
                              placeholder="Buscar distrito…"
                              activos
                              className="w-full"
                              inputClassName="h-10 w-full"
                              dropdownClassName="min-w-[22rem] max-w-[34rem]"
                              limit={25}
                              municipalityFilter={senderMunicipalityId}
                            />
                          ) : (
                            <BranchReceptoraComboBox
                              value={value ? Number(value) : ''}
                              onChange={(id) => onChange((id || undefined) as any)}
                              placeholder="Buscar servicio…"
                              activos
                              className="w-full"
                              inputClassName="h-10 w-full"
                              dropdownClassName="min-w-[22rem] max-w-[34rem]"
                              limit={25}
                              municipalityFilter={senderMunicipalityId}
                              branchTypeFilter={null}
                            />
                          )}

                          {errors.branch_receiver_id?.message ? (
                            <p className="mt-1 text-xs text-rose-600">
                              {errors.branch_receiver_id?.message}
                            </p>
                          ) : (
                            <p className="mt-1 text-xs text-gray-500">
                              {isPrivilegedForDistricts
                                ? 'Busca y selecciona el distrito (emisora).'
                                : 'Busca y selecciona el servicio (receptora).'}
                            </p>
                          )}
                        </div>
                      )}
                    />
                  </FormBlockWrapper>

                  <AddSuppliesItem
                    watch={watch}
                    control={control}
                    register={register}
                    errors={errors}
                    setValue={setValue}
                    clearErrors={clearErrors}
                    setError={setError}
                    setStockViolation={handleSetStockViolation}
                  />
                </div>
              </div>

              <FormFooter
                isLoading={isLoading}
                submitBtnText={id ? 'Update Invoice' : 'Crear solicitud'}
              />
            </>
          );
        }}
      </Form>

      <ConfirmActionModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirmSubmit}
        title="Confirmar creación"
        description="¿Deseas crear esta solicitud con los datos ingresados?"
        confirmText="Sí, crear"
        cancelText="Volver"
        loading={isLoading}
        overlayClass={OVERLAY_SEDES}
        backdropBlur="none"
      />
      <ResultModal
        open={successOpen}
        onClose={() => {
          setSuccessOpen(false);
          if (postSuccessUrl) router.push(postSuccessUrl);
        }}
        type="success"
        title="Solicitud creada"
        message="La solicitud se guardó correctamente."
        overlayClass={OVERLAY_SEDES}
        backdropBlur="none"
      />

      <ResultModal
        open={errorOpen.open}
        onClose={() => setErrorOpen({ open: false })}
        type="error"
        title="No se pudo crear la solicitud"
        message={errorOpen.msg}
        overlayClass={OVERLAY_SEDES}
        backdropBlur="none"
      />
    </>
  );
}
