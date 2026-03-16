'use client';

import { useState, useEffect, useCallback } from 'react';
import { SubmitHandler, Controller } from 'react-hook-form';
import { Form } from '@core/ui/form';
import { Text, Input, Select, Textarea } from 'rizzui';
import { PhoneNumber } from '@core/ui/phone-input';
import { DatePicker } from '@core/ui/datepicker';
import {
  FormBlockWrapper,
  renderOptionDisplayValue,
} from '@/app/shared/invoice/form-utils';
import FormFooter from './form-footer';
import { toast } from 'react-hot-toast';
import {
  RequestFormInput,
} from '@/validators/create-request.schema';
import { RequestService } from '@/services/requestService';
import { useRouter } from 'next/navigation';
import { BranchService, Branch } from '@/services/branchService';
import { AddSuppliesItem } from './add-supplies';
const invoiceItems = [
  { supply_id: undefined, requested_quantity: 1, authorized_quantity: 1 },
];
import { SupplyService, Supply } from '@/services/supplyService';
import { StockAverageService } from '@/services/stockAverageService';
import { AuthorizedFormInput, requestFormSchema } from '@/validators/authorize-request.schema'; 

export const statusOptions = [
  { value: 'Autorizada', label: 'Autorizada' },
  { value: 'Lista para recoger', label: 'Lista para recoger' },
  { value: 'Completada', label: 'Completada' },
];

export default function AuthorizeRequest({
  id,
  record,
}: {
  id?: string;
  record?: RequestFormInput;
}) {

  useEffect(() => {
    try {
      console.log('[AuthorizeRequest] mounted, props:', { id });
    } catch (err) {
      console.debug('Error logging props in AuthorizeRequest', err);
    }
  }, [id, record]);
  const [reset, setReset] = useState({});
  const [isLoading, setLoading] = useState(false);
  const [response, setResponse] = useState<any>(null);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [generalErr, setGeneralErr] = useState<string | null>(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [supplies, setSupplies] = useState<Supply[]>([]);
  const [stockViolations, setStockViolations] = useState<Record<number, boolean>>({});
  const handleSetStockViolation = useCallback((idx: number, v: boolean) => {
    setStockViolations((s) => ({ ...s, [idx]: v }));
  }, []);

  const router = useRouter();

  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  const DEBUG_FORM = false;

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


  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (record) {

          setReset({
            ...record,
            details: record.details?.map((d) => ({ ...d })) ?? invoiceItems,
          } as any);
          return;
        }
        if (!id) return;

        const item = await RequestService.getById(Number(id));
        if (cancelled) return;

        console.log('[AuthorizeRequest] fetched item (raw):', item);
        let sourceItem = item;
        if (!sourceItem) {
          console.log('[AuthorizeRequest] no direct item found for id', id, '— trying fallback list with bodega_central');
          try {
            const alt = await RequestService.list({ request_id: Number(id)});
            console.log('[AuthorizeRequest] fallback list result:', alt);
            if (Array.isArray(alt) && alt.length > 0) {
              sourceItem = alt[0];
            } else {
              console.log('[AuthorizeRequest] fallback did not return any items for id', id);
            }
          } catch (err) {
            console.error('[AuthorizeRequest] fallback list error', err);
          }
        }
        if (!sourceItem) {
          console.log('[AuthorizeRequest] no item found after fallback for id', id);

          try {
            const apiUrl = typeof window !== 'undefined' && (process.env.NEXT_PUBLIC_API_URL || '')
              ? `${process.env.NEXT_PUBLIC_API_URL}/requests?request_id=${encodeURIComponent(String(id))}`
              : null;
            if (apiUrl) {
              console.log('[AuthorizeRequest] performing direct fetch to', apiUrl);
              const resp = await fetch(apiUrl, { credentials: 'include' });
              const json: any = await resp.json();
              console.log('[AuthorizeRequest] direct fetch response:', resp.status, json);
              if (json && json.success && Array.isArray(json.data) && json.data.length > 0) {
                sourceItem = json.data[0];
                console.log('[AuthorizeRequest] direct fetch found item:', sourceItem);
              } else {
                try {
                  const apiUrl2 = `${apiUrl}&bodega_central=true`;
                  console.log('[AuthorizeRequest] performing direct fetch fallback to', apiUrl2);
                  const resp2 = await fetch(apiUrl2, { credentials: 'include' });
                  const json2: any = await resp2.json();
                  console.log('[AuthorizeRequest] direct fetch fallback response:', resp2.status, json2);
                  if (json2 && json2.success && Array.isArray(json2.data) && json2.data.length > 0) {
                    sourceItem = json2.data[0];
                    console.log('[AuthorizeRequest] direct fetch fallback found item:', sourceItem);
                  }
                } catch (err) {
                  console.error('[AuthorizeRequest] direct fetch fallback error', err);
                }
              }
            }
          } catch (err) {
            console.error('[AuthorizeRequest] direct fetch error', err);
          }

          if (!sourceItem) return;
        }

        const rawDetails = sourceItem.request_details ?? [];
        const enrichedDetails = await Promise.all(
          rawDetails.map(async (d: any) => {
            let supply_code = '';
            let description = '';
            let stockValue: number | null = null;
            try {
              if (d.supply_id) {
                const s = await SupplyService.getById(Number(d.supply_id));
                supply_code = s.supply_code ?? '';
                description = `${s.supply_name}${s.supply_description ? ' - ' + s.supply_description : ''}`;

                try {
                  const rows = await StockAverageService.getReportFiltered({ supply_id: s.supply_id });
                  if (Array.isArray(rows) && rows.length > 0) {
                    const r = rows[0] as any;
                    const remote = r.existence ?? r.stock_quantity ?? r.stock ?? r.currentStock ?? null;
                    if (remote != null) stockValue = Number(remote);
                  }
                } catch (err) {

                  console.debug('[AuthorizeRequest] stock lookup failed for', d.supply_id, err);
                }

                if (stockValue == null) {
                  const maybeStock = (s as any).stock ?? (s as any).currentStock ?? (s as any).stock_quantity ?? (s as any).existence ?? null;
                  if (maybeStock != null) stockValue = Number(maybeStock);
                }
              }
            } catch (err) {
+
              console.debug('[AuthorizeRequest] supply lookup failed for', d.supply_id, err);
            }

            const stockLabel = stockValue != null ? ` (Stock disponible: ${stockValue})` : '';

            return {
              request_detail_id: d.request_detail_id ?? undefined,
              supply_id: d.supply_id ?? undefined,
              supply_code,
              description: `${description}${stockLabel}`,
              requested_quantity: Number(d.requested_quantity ?? 1),
              authorized_quantity: Number(d.authorized_quantity ?? d.requested_quantity ?? 1),
              available_stock: stockValue,
            };
          })
        );

        const mapped: any = {
          requisition_no: sourceItem.requisition_no ?? '',
          issue_date: sourceItem.issue_date ?? new Date().toString(),
          status: sourceItem.status ?? 'Autorizada',
          branch_receiver_id: sourceItem.branch_receiver_id ?? undefined,
          delivery_date: sourceItem.delivery_date ?? null,
          details: enrichedDetails,
        };

        console.log('[AuthorizeRequest] mapped:', mapped);
        setReset(mapped as any);
      } catch (err: any) {

        console.error('[AuthorizeRequest] error fetching record', err?.message || err);
        setGeneralErr('No fue posible cargar la solicitud.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, record]);

  const onSubmit: SubmitHandler<RequestFormInput> = async (data) => {

    try {

      console.debug('[Page] onSubmit invoked', { time: Date.now(), details: data?.details?.length ?? 0 });
    } catch (err) {}
    console.log("Data a enviar", data);
    setLoading(true);
    if (data.delivery_date === '') {
      data.delivery_date = null;
    }
    // ES AQUIIIII
    // Runtime validation: compute stock violations from submitted data.details
    try {
      const details = data.details ?? [];
      const runtimeViolation = details.some((d: any) => {
        const avail = d?.available_stock;
        if (avail === undefined || avail === null) return false; // no stock info -> cannot evaluate
        const availNum = Number(avail);
        const authNum = Number(d?.authorized_quantity ?? 0);
        return Number.isFinite(availNum) && Number.isFinite(authNum) && authNum > availNum;
      });
      if (runtimeViolation) {
        toast.error(<Text as="b">Hay cantidades autorizadas que superan el stock disponible. Corrija antes de enviar.</Text>);
        setLoading(false);
        return;
      }
    } catch (err) {
      // Fallback to previous state-based check if something goes wrong
      if (Object.values(stockViolations).some((v) => v)) {
        toast.error(<Text as="b">Hay cantidades autorizadas que superan el stock disponible. Corrija antes de enviar.</Text>);
        setLoading(false);
        return;
      }
    }

    try {
      if (id) {
        // Forzar authorized_quantity a 0 si el stock es null, 0 o undefined
        // Build payload: force authorized_quantity = 0 when stock is explicitly null or 0.
        // To be robust, if the current form detail does not include available_stock,
        // try to fall back to the seeded `reset.details` values (the loaded request) to decide.
        const seededDetails: any[] = (reset as any)?.details ?? [];
        const detailsPayload = (data.details ?? []).map((d: any) => {
          // get available stock from submitted detail if present
          let avail: number | null | undefined = undefined;
          if (Object.prototype.hasOwnProperty.call(d, 'available_stock')) {
            avail = d.available_stock === null ? null : Number(d.available_stock);
          }

          // fallback: try to find in seeded/reset details by request_detail_id
          if (avail === undefined) {
            try {
              const found = seededDetails.find((s) => s.request_detail_id === d.request_detail_id);
              if (found && Object.prototype.hasOwnProperty.call(found, 'available_stock')) {
                const raw = found.available_stock;
                avail = raw === null ? null : Number(raw);
              }
            } catch (err) {
              // ignore
            }
          }

          const shouldForceZero = avail === null || avail === 0;

          return {
            request_detail_id: d.request_detail_id,
            authorized_quantity: shouldForceZero ? 0 : Number(d.authorized_quantity ?? 0),
          };
        });
  const result = await RequestService.authorize(Number(id), detailsPayload);
  toast.success(<Text as="b">Solicitud autorizada exitosamente</Text>);
  console.log('Solicitud autorizada ', result);

        try {
          const newDetails = (result.request_details ?? []).map((d: any) => ({
            request_detail_id: d.request_detail_id,
            supply_id: d.supply_id,
            supply_code: (d.supply && d.supply.supply_code) || undefined,
            description: (d.supply && d.supply.supply_name) || '',
            requested_quantity: Number(d.requested_quantity ?? 1),
            authorized_quantity: Number(d.authorized_quantity ?? d.requested_quantity ?? 1),
            available_stock: null,
          }));
          setReset((r: any) => ({
            ...r,
            details: newDetails,
          }));
          try {
            await sleep(500);
            router.push(`/request/${id}`);
          } catch (err) {

          }
        } catch (err) {

        }
      } else {

        const createPayload: any = {
          requisition_no: data.requisition_no,
          issue_date: data.issue_date,
          branch_receiver_id: data.branch_receiver_id,
          delivery_date: data.delivery_date ?? null,
          details: (data.details ?? []).map((d: any) => ({
            supply_id: d.supply_id,
            requested_quantity: Number(d.requested_quantity ?? 0),
          })),
        };

        const result = await RequestService.create_manual(createPayload);
        toast.success(<Text as="b">Solicitud ingresada exitosamente</Text>);
        console.log('Solicitud creada ', result);
        // navigate to the newly created request detail page (small delay to show toast)
        try {
          if (result && (result as any).request_id) {
            await sleep(500);
            router.push(`/request/${(result as any).request_id}`);
            return;
          }
        } catch (err) {
          // ignore navigation errors
        }
        setTimeout(() => {
          setReset({
            requisition_no: '',
            issue_date: '',
            delivery_date: null,
            status: 'Autorizada',
            details: invoiceItems,
            branch_receiver_id: undefined,
          });
        }, 600);
      }
    } catch (error) {
      console.error('Error al procesar:', error);
      setResponse(error);
      toast.error(<Text as="b">Error al procesar la solicitud. Por favor, verifica los datos.</Text>);
    } finally {
      setLoading(false);
    }
  };

  const newItems = record?.details
    ? record.details.map((item) => ({ ...item }))
    : invoiceItems;

  const branchesOptions = branches.map((m) => ({
    value: m.branch_id,
    label: m.branch_name,
  }));

  // show reset changes in console to verify seeding happened
  useEffect(() => {
    // eslint-disable-next-line no-console
    console.log('[AuthorizeRequest] reset state changed:', reset);
  }, [reset]);


  return (
    <>

      <Form<RequestFormInput>
      validationSchema={DEBUG_FORM ? undefined : (requestFormSchema as any)}
      resetValues={reset}
      onSubmit={onSubmit}
      useFormProps={{
        defaultValues: {
          ...(record ?? {}),
          requisition_no: '',
          issue_date: new Date().toString(),
          status: 'Autorizada',
          details: newItems,
          branch_receiver_id: undefined,
        },
      }}
      className="flex flex-grow flex-col @container [&_label]:font-medium"
    >
  {({ register, control, watch, formState: { errors }, setValue, clearErrors, setError }) => {
        const watchedStatus = watch('status');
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
                      readOnly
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
                            disabled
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
                            disabled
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
                            // disabled in readonly mode (no-op)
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
                          disabled
                        />
                      )}
                    />
                  </div>
                </FormBlockWrapper>
                <FormBlockWrapper
                  title={'Solicitud hecha en:'}
                  description={'Distrito o servicio desde el que se hizo la solicitud'}
                >
                  <Controller
                    name="branch_receiver_id"
                    control={control}
                    render={({ field: { name, onChange, value } }) => (
                      <Select
                        dropdownClassName="!z-10 h-auto"
                        inPortal={false}
                        options={branchesOptions.map((opt) => ({
                          ...opt,
                          value: String(opt.value),
                        }))}
                        value={value ? String(value) : ''}
                        onChange={(selected) => {
                          // no-op in readonly mode
                        }}
                        name={name}
                        label="Sede o distrito"
                        error={errors?.branch_receiver_id?.message}
                        getOptionValue={(option) => option.value}
                        getOptionDisplayValue={(option) =>
                          renderOptionDisplayValue(option.label)
                        }
                        displayValue={(selected: string) => {
                          if (!selected) return 'Seleccione sede o distrito';
                          const option = branchesOptions.find(
                            (opt) => String(opt.value) === selected
                          );
                          return option ? option.label : '';
                        }}
                        disabled
                      />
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
                  readOnly
                />
              </div>
            </div>
            <FormFooter
              isLoading={isLoading}
              submitBtnText={id ? 'Autorizar solicitud' : 'Crear solicitud'}
            />
          </>
        );
      }}
    </Form>
    </>
  );
}