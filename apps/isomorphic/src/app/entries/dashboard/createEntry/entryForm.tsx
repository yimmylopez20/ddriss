'use client';

import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { useMemo, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Button } from 'rizzui';
import {
  PiCheckCircleDuotone,
  PiPaperPlaneTiltDuotone,
  PiWarningCircleDuotone,
} from 'react-icons/pi';
import EntryHeader from './entryHeader';
import EntryDetails from './entryDetails';
import { EntryService, type CreateEntryPayload } from '@/services/entryService';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';

export type DetailRow = {
  supply_id: number | '';
  unit_quantity: number | '';
  entry_price: number | '';
  expiration_date?: string;
  batch_code: string;
};

export type EntryFormValues = {
  entry_date: string;
  reference_document: string;
  branch_id: number;
  details: DetailRow[];
};

const money = (n: number) => (Number.isFinite(n) ? n.toFixed(2) : '0.00');

function ModalBase({
  open,
  onClose,
  children,
  size = 'md',
}: {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);
  if (!mounted || !open) return null;

  const maxW =
    size === 'sm' ? 'max-w-md' : size === 'lg' ? 'max-w-2xl' : 'max-w-xl';

  return createPortal(
    <div className="fixed inset-0 z-[2147483647]">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div
        className={`absolute left-1/2 top-1/2 w-[92vw] -translate-x-1/2 -translate-y-1/2 rounded-xl bg-white p-5 shadow-2xl ${maxW}`}
        role="dialog"
        aria-modal="true"
      >
        {children}
      </div>
    </div>,
    document.body
  );
}

export default function EntryForm() {
  const router = useRouter();
  const { user } = useAuth();
  const role = (user as any)?.role_name as string | undefined;
  const branch_id = Number((user as any)?.branch_id);
  const isAuxBodegaCentral = role === 'Auxiliar de bodega' && branch_id === 1;
  const isRestricted = role === 'Encargado de bodega' || (role === 'Auxiliar de bodega' && branch_id !== 1);

  const methods = useForm<EntryFormValues>({
    defaultValues: {
      entry_date: '',
      reference_document: '',
      branch_id: 0,
      details: [
        {
          supply_id: '',
          unit_quantity: '',
          entry_price: '',
          expiration_date: '',
          batch_code: '',
        },
      ],
    },
    mode: 'onChange',
  });

  const {
    handleSubmit,
    formState: { isSubmitting, isValid },
  } = methods;

  const [serverErr, setServerErr] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [successOpen, setSuccessOpen] = useState(false);

  useEffect(() => {
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  const details = useWatch({ control: methods.control, name: 'details' }) ?? [];

  const total = useMemo(
    () =>
      details.reduce((acc: number, d: DetailRow) => {
        const q = Number(d.unit_quantity);
        const p = Number(d.entry_price);
        return acc + (Number.isFinite(q) && Number.isFinite(p) ? q * p : 0);
      }, 0),
    [details]
  );

  function buildPayload(values: EntryFormValues): any {
    const base = {
      entry_date: values.entry_date,
      reference_document: values.reference_document.trim(),
      ...(values.branch_id ? { branch_id: Number(values.branch_id) } : {}),
    } as any;

    base.details = values.details.map((d) => {
      const qty = Number(d.unit_quantity);
      if (!Number.isInteger(qty) || qty < 1) throw new Error('Cantidad debe ser un entero ≥ 1.');
      if (!d.batch_code?.trim()) throw new Error('Código de lote es requerido.');
      if (!d.supply_id) throw new Error('Debes seleccionar un insumo.');

      const detailBase: any = {
        supply_id: Number(d.supply_id),
        unit_quantity: qty,
        batch_code: d.batch_code.trim(),
        ...(d.expiration_date ? { expiration_date: d.expiration_date } : {}),
      };

      if (!isRestricted || isAuxBodegaCentral) {
        const price = Number(d.entry_price);
        if (!/^\d+(\.\d{1,2})?$/.test(String(price))) throw new Error('Precio inválido (máx. 2 decimales).');
        detailBase.entry_price = price;
      }

      return detailBase;
    });

    return base;
  }

  const openConfirm = () => {
    setServerErr(null);
    setConfirmOpen(true);
  };

  const confirmAndSubmit = handleSubmit(async (values) => {
    setServerErr(null);
    try {
      const payload = buildPayload(values);
      await EntryService.create(payload);
      setConfirmOpen(false);
      setSuccessOpen(true);
    } catch (e: any) {
      setConfirmOpen(false);
      const status = e?.response?.status;
      const serverMsg: string | undefined = e?.response?.data?.message || e?.message || undefined;

      const duplicateReference =
        typeof serverMsg === 'string' &&
        serverMsg.toLowerCase().includes('ya existe') &&
        (serverMsg.toLowerCase().includes('entrada') || serverMsg.toLowerCase().includes('document'));

      if (duplicateReference) {
        // mark the specific field with the server error so the UI attaches it to the input
        (methods ?? {}).setError?.('reference_document' as any, {
          type: 'manual',
          message: serverMsg || 'El número de documento ya existe. Ingresa otro.',
        });
        setServerErr(null);
      } else {
        setServerErr(serverMsg || 'No se pudo registrar la entrada.');
      }
    }
  });

  const goToList = () => {
    setSuccessOpen(false);
    document.body.style.overflow = '';
    router.push('/entries/dashboard/tableEntry');
  };

  return (
    <FormProvider {...methods}>
      <div className="space-y-6">
        <EntryHeader className="grid grid-cols-12 gap-4" />
        <EntryDetails className="grid grid-cols-12 gap-4" />

        <div className="sticky bottom-0 z-10 -mx-6 border-t border-gray-200/70 bg-white/80 backdrop-blur supports-[backdrop-filter]:bg-white/60">
          <div className="mx-auto flex max-w-screen-xl items-center justify-between px-6 py-3">
            <div className="text-sm text-gray-600">
              <span>Total</span>
              <span className="ms-2 font-semibold text-gray-900">Q {money(total)}</span>
            </div>
            <div className="flex items-center gap-4">
              {serverErr && (
                <span className="max-w-[380px] text-[13px] text-rose-600 line-clamp-2">{serverErr}</span>
              )}
              <Button
                onClick={openConfirm}
                isLoading={isSubmitting}
                disabled={!isValid || isSubmitting}
                className="shadow-sm"
              >
                <PiPaperPlaneTiltDuotone className="me-2 size-[18px]" />
                Guardar entrada
              </Button>
            </div>
          </div>
        </div>
      </div>

      <ModalBase open={confirmOpen} onClose={() => setConfirmOpen(false)}>
        <div className="flex items-start gap-3">
          <div className="mt-1 rounded-lg bg-amber-50 p-2">
            <PiWarningCircleDuotone className="size-6 text-amber-600" />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold">Confirmar registro</h3>
            <p className="mt-1 text-sm text-gray-600">
              ¿Deseas registrar esta entrada? Se actualizará el stock y se crearán los lotes y movimientos.
            </p>
            <div className="mt-5 flex items-center justify-end gap-3">
              <Button variant="outline" onClick={() => setConfirmOpen(false)}>Cancelar</Button>
              <Button onClick={confirmAndSubmit}>Sí, registrar</Button>
            </div>
          </div>
        </div>
      </ModalBase>

      <ModalBase open={successOpen} onClose={goToList} size="sm">
        <div className="flex items-start gap-3">
          <div className="mt-1 rounded-lg bg-emerald-50 p-2">
            <PiCheckCircleDuotone className="size-6 text-emerald-600" />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold">Entrada registrada</h3>
            <p className="mt-1 text-sm text-gray-600">Se guardó correctamente.</p>
            <div className="mt-5 flex items-center justify-end">
              <Button onClick={goToList}>Ir a Entradas</Button>
            </div>
          </div>
        </div>
      </ModalBase>
    </FormProvider>
  );
}
