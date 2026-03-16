'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { SubmitHandler, Controller } from 'react-hook-form';
import { Form } from '@core/ui/form';
import { Text, Input } from 'rizzui';
import { DatePicker } from '@core/ui/datepicker';
import {
  FormBlockWrapper,
  renderOptionDisplayValue,
} from '@/app/shared/invoice/form-utils';
import FormFooter from '../create_manual/form-footer';
import { RequestSendInput, requestFormSchema } from '@/validators/send-request.schema';
import { RequestService } from '@/services/requestService';
import { BranchService, Branch } from '@/services/branchService';
import { AddSuppliesItem } from './add-supplies';
import { SupplyService, Supply } from '@/services/supplyService';

import ConfirmActionModal from '@/app/request/dashboard/components/confirmActionModal';
import ResultModal from '@/app/request/dashboard/components/resultModal';

const OVERLAY_SEDES = 'bg-black/50 backdrop-blur-sm';

const invoiceItems = [
  { supply_id: undefined, requested_quantity: 1, authorized_quantity: 1 },
];

export default function CreateRequest({
  id,
  record,
}: {
  id?: string;
  record?: RequestSendInput;
}) {
  const router = useRouter();
  const [reset, setReset] = useState({});
  const [isLoading, setLoading] = useState(false);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [generalErr, setGeneralErr] = useState<string | null>(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [supplies, setSupplies] = useState<Supply[]>([]);
  const [stockViolations, setStockViolations] = useState<Record<number, boolean>>({});

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [successOpen, setSuccessOpen] = useState(false);
  const [errorOpen, setErrorOpen] = useState<{ open: boolean; msg?: string }>({ open: false });

  const pendingDataRef = useRef<RequestSendInput | null>(null);

  const handleSetStockViolation = useCallback((idx: number, v: boolean) => {
    setStockViolations((s) => ({ ...s, [idx]: v }));
  }, []);

  useEffect(() => {
    (async () => {
      try {
        setCatalogLoading(true);
        const [bt, sp] = await Promise.all([
          BranchService.getAllFiltered({ activos: true }),
          SupplyService.getAll({ activos: true }),
        ]);
        setBranches(bt);
        setSupplies(sp);
      } catch (e: any) {
        setGeneralErr(e?.message || 'Error cargando catálogos');
      } finally {
        setCatalogLoading(false);
      }
    })();
  }, []);

  const onSubmit: SubmitHandler<RequestSendInput> = async (data) => {
    if (Object.values(stockViolations).some(Boolean)) {
      setErrorOpen({ open: true, msg: 'Hay cantidades autorizadas que superan el stock disponible.' });
      return;
    }

    pendingDataRef.current = data;
    setConfirmOpen(true);
  };

  const handleConfirmSubmit = async () => {
    const data = pendingDataRef.current;
    if (!data) return;

    try {
      setLoading(true);
      await RequestService.send_request(data);
      setConfirmOpen(false);
      setSuccessOpen(true);
      router.push('/request/dashboard/tableRequest#enviadas');

      setReset({
        requisition_no: '',
        issue_date: '',
        delivery_date: null,
        details: invoiceItems,
        branch_receiver_id: undefined,
      });
    } catch (error: any) {
      console.error('Error al enviar la solicitud:', error);
      let errorMessage = error?.response?.data?.message
        || error?.response?.data?.errors
        || error?.message
        || 'Error al enviar la solicitud. Por favor, verifica los datos.';

      if (Array.isArray(errorMessage)) {
        errorMessage = errorMessage.join(' ');
      } else if (typeof errorMessage === 'object' && errorMessage !== null) {
        errorMessage = Object.values(errorMessage)
          .flat()
          .map((item) => String(item))
          .join(' ');
      }

      setConfirmOpen(false);
      setErrorOpen({ open: true, msg: errorMessage });
    } finally {
      setLoading(false);
      pendingDataRef.current = null;
    }
  };

  const newItems = record?.details
    ? record.details.map((item) => ({ ...item }))
    : invoiceItems;

  const branchesOptions = branches.map((m) => ({
    value: m.branch_id,
    label: m.branch_name,
  }));

  return (
    <>
      <Form<RequestSendInput>
        validationSchema={requestFormSchema as any}
        resetValues={reset}
        onSubmit={onSubmit}
        useFormProps={{
          defaultValues: {
            ...record,
            requisition_no: '',
            issue_date: new Date().toString(),
            details: newItems,
          },
        }}
        className="flex flex-grow flex-col @container [&_label]:font-medium"
      >
        {({ register, control, watch, formState: { errors }, setValue, clearErrors, setError }) => {
          return (
            <>
              <div className="flex-grow pb-10">
                <div className="grid grid-cols-1 gap-8 divide-y divide-dashed divide-gray-200 @2xl:gap-10 @3xl:gap-12">
                  <FormBlockWrapper
                    title={'Datos de la requisición:'}
                    description={'Datos generales del documento'}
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
                              inputProps={{ label: 'Fecha de requisición' }}
                              placeholderText="Seleccionar fecha"
                              selected={value ? new Date(String(value)) : null}
                              onChange={(d: Date | null) => onChange(d ?? null)}
                            />
                          )}
                        />
                      </div>
                    </div>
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
                submitBtnText={id ? 'Actualizar' : 'Enviar solicitud'}
              />
            </>
          );
        }}
      </Form>

      {/* === Modales con overlay de "Sedes" === */}
      <ConfirmActionModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirmSubmit}
        title="Confirmar envío"
        description="¿Deseas enviar esta solicitud con los datos ingresados?"
        confirmText="Sí, enviar"
        cancelText="Volver"
        loading={isLoading}
        overlayClass={OVERLAY_SEDES}
        backdropBlur="none"
      />

      <ResultModal
        open={successOpen}
        onClose={() => setSuccessOpen(false)}
        type="success"
        title="Solicitud enviada"
        message="La solicitud se envió correctamente."
        overlayClass={OVERLAY_SEDES}
        backdropBlur="none"
      />

      <ResultModal
        open={errorOpen.open}
        onClose={() => setErrorOpen({ open: false })}
        type="error"
        title="No se pudo enviar la solicitud"
        message={errorOpen.msg}
        overlayClass={OVERLAY_SEDES}
        backdropBlur="none"
      />
    </>
  );
}
