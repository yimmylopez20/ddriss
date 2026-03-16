"use client";

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import toast from 'react-hot-toast';
import { Button, Title, Badge } from 'rizzui';
import { PiArrowLeftDuotone } from 'react-icons/pi';
import { DatePicker } from '@core/ui/datepicker';
import { RequestService, type RequestItem } from '@/services/requestService';
import ConfirmActionModal from '@/app/request/dashboard/components/confirmActionModal';

const OVERLAY_SEDES = 'bg-black/50 backdrop-blur-sm';
/* ---- utilidades de formato ---- */
function parseLocalDateOnly(iso?: string): Date | null {
  if (!iso) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 0, 0, 0, 0);
}
function formatDateEs(input?: string | null) {
  if (!input) return '—';
  const d = /^\d{4}-\d{2}-\d{2}$/.test(input) ? parseLocalDateOnly(input) : new Date(input!);
  if (!d || isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
}
function statusPillClasses(s?: string) {
  const ok = ['Autorizada', 'Completada', 'Lista para recoger'].includes(String(s));
  return ok
    ? 'bg-emerald-50 text-emerald-700'
    : 'bg-gray-100 text-gray-700';
}
function formatInputDate(date: Date | null | undefined): string {
  if (!date || Number.isNaN(date.getTime())) return '';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
/* -------------------------------- */

export default function RequestDetailPage() {
  const { request_id } = useParams<{ request_id: string }>();
  const searchParams = useSearchParams(); 
  const originView = searchParams.get('view'); 
  const canModerate = originView === 'recibidas'; 
  const id = Number(request_id);

  // auth / role-based visibility: hide prices for 'Encargado de bodega'
  // While auth is resolving, hide price columns to avoid a flash (user may be undefined briefly)
  const { user, loading: authLoading } = useAuth();
  const roleName = (user as any)?.role_name ?? (user as any)?.role ?? null;
  const hidePricesForEncargado = authLoading ? true : roleName === 'Encargado de bodega';

  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [data, setData] = useState<RequestItem | null>(null);
  const toNum = (v: any) => {
  const n = typeof v === 'string' ? Number(v) : Number(v);
  return Number.isFinite(n) ? n : 0;
};
const money = (v: any) => `Q ${toNum(v).toFixed(2)}`;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setErr(null);
        if (!Number.isFinite(id)) throw new Error('URL inválida: falta el id de solicitud.');

        // Busca exacto por id; si no viene por la política de branch, intenta también con bodega_central
        const first = await RequestService.getById(id);
        if (cancelled) return;
        if (first) { setData(first); return; }

        const alt = await RequestService.list({ request_id: id, bodega_central: true });
        if (cancelled) return;
        setData(alt[0] ?? null);
        if (!alt[0]) setErr('No se encontró la solicitud.');
      } catch (e: any) {
        if (!cancelled) setErr(e?.message || 'No fue posible cargar la solicitud.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [id]);

  const itemsCount = useMemo(() => data?.request_details?.length ?? 0, [data]);

  // modal / completion state
  const router = useRouter();
  const [deliveryDate, setDeliveryDate] = useState<string>('');
  const [completing, setCompleting] = useState(false);
  const [completeErr, setCompleteErr] = useState<string | null>(null);
  const [confirmReadyOpen, setConfirmReadyOpen] = useState(false);
  const [confirmDeactivateOpen, setConfirmDeactivateOpen] = useState(false);
  const [confirmCompleteOpen, setConfirmCompleteOpen] = useState(false);

  const handleReady = async () => {
    if (!Number.isFinite(id)) return setCompleteErr('ID inválido');
        setCompleting(true);
        setCompleteErr(null);
        try {
          const updated = await RequestService.ready(id);
          try {
            const normalize = (item: any) => {
              if (!item) return item;
              if (Array.isArray(item.request_details)) {
                item.request_details = item.request_details.map((d: any) => ({
                  ...d,
                  requested_quantity: d.requested_quantity == null ? d.requested_quantity : Number(d.requested_quantity),
                  authorized_quantity: d.authorized_quantity == null ? d.authorized_quantity : Number(d.authorized_quantity),
                  unit_price: d.unit_price == null ? d.unit_price : Number(d.unit_price),
                  subtotal: d.subtotal == null ? d.subtotal : Number(d.subtotal),
                }));
              }
              return item;
            };

            const withDetails = (updated.request_details && updated.request_details.length > 0)
              ? normalize(updated)
              : (await (async () => { const fresh = await RequestService.getById(id); return fresh ? normalize(fresh) : normalize(updated); })());

            setData(withDetails as any);
          } catch (e) {

            setData(updated as any);
          }
          toast.success('Solicitud marcada como: Lista para entregar');
          await new Promise((r) => setTimeout(r, 500));
          setConfirmReadyOpen(false);
          try { router.refresh(); } catch (e) { /* ignore if not supported */ }
        } catch (e: any) {
          const msg = e?.message || 'Error completando la solicitud';
          setCompleteErr(msg);
          toast.error(msg);
        } finally {
          setCompleting(false);
        }
  };

  const handleDeactivate = async () => {
    if (!Number.isFinite(id)) return setCompleteErr('ID inválido');
        setCompleting(true);
        setCompleteErr(null);
        try {
          
          const updated = await RequestService.deactivate(id);
          
          try {
            const normalize = (item: any) => {
              if (!item) return item;
              if (Array.isArray(item.request_details)) {
                item.request_details = item.request_details.map((d: any) => ({
                  ...d,
                  requested_quantity: d.requested_quantity == null ? d.requested_quantity : Number(d.requested_quantity),
                  authorized_quantity: d.authorized_quantity == null ? d.authorized_quantity : Number(d.authorized_quantity),
                  unit_price: d.unit_price == null ? d.unit_price : Number(d.unit_price),
                  subtotal: d.subtotal == null ? d.subtotal : Number(d.subtotal),
                }));
              }
              return item;
            };

            const withDetails = (updated.request_details && updated.request_details.length > 0)
              ? normalize(updated)
              : (await (async () => { const fresh = await RequestService.getById(id); return fresh ? normalize(fresh) : normalize(updated); })());

            
            setData(withDetails as any);
          } catch (e) {
            
            setData(updated as any);
          }
          
          toast.success('Solicitud anulada');
          await new Promise((r) => setTimeout(r, 500));
          setConfirmDeactivateOpen(false);
          
          try { router.refresh(); } catch (e) { /* ignore if not supported */ }
          
        } catch (e: any) {
          
          const msg = e?.message || 'Error anulando la solicitud';
          setCompleteErr(msg);
          toast.error(msg);
        } finally {
          setCompleting(false);
        }
  };

  const handleConfirmComplete = async () => {
    if (!Number.isFinite(id)) return setCompleteErr('ID inválido');
    setCompleting(true);
    setCompleteErr(null);
    try {
      const payload = { delivery_date: deliveryDate || null } as { delivery_date?: string | null };
      const updated = await RequestService.complete(id, payload);
      try {
        const normalize = (item: any) => {
          if (!item) return item;
          if (Array.isArray(item.request_details)) {
            item.request_details = item.request_details.map((d: any) => ({
              ...d,
              requested_quantity: d.requested_quantity == null ? d.requested_quantity : Number(d.requested_quantity),
              authorized_quantity: d.authorized_quantity == null ? d.authorized_quantity : Number(d.authorized_quantity),
              unit_price: d.unit_price == null ? d.unit_price : Number(d.unit_price),
              subtotal: d.subtotal == null ? d.subtotal : Number(d.subtotal),
            }));
          }
          return item;
        };

        const withDetails = (updated.request_details && updated.request_details.length > 0)
          ? normalize(updated)
          : (await (async () => { const fresh = await RequestService.getById(id); return fresh ? normalize(fresh) : normalize(updated); })());

        setData(withDetails as any);
      } catch (e) {

        setData(updated as any);
      }
      toast.success('Solicitud completada exitosamente');
      await new Promise((r) => setTimeout(r, 500));
      setConfirmCompleteOpen(false);
      try { router.refresh(); } catch (e) { /* ignore if not supported */ }
    } catch (e: any) {
      const msg = e?.message || 'Error completando la solicitud';
      setCompleteErr(msg);
      toast.error(msg);
    } finally {
      setCompleting(false);
    }
  };

  if (loading) return <div className="p-6">Cargando…</div>;
  const backHref = '/requestAdmin/dashboard/tableRequest#generales';

    if (err)
        return (
          <section className="space-y-4 p-6">
            <div className="flex items-center justify-between">
              <Title as="h1" className="text-2xl font-semibold">Detalle de solicitud</Title>
              <Link href={backHref} className="inline-flex">
                <Button variant="outline"><PiArrowLeftDuotone className="me-2 size-[18px]" /> Volver</Button>
              </Link>
            </div>
            <div className="rounded-md border border-rose-200 bg-rose-50 p-4 text-rose-700">{err}</div>
          </section>
        );
    
  if (!data) return null;

  const senderName = data.branch_sender?.branch_name ?? `#${data.branch_sender_id}`;
  const receiverName = data.branch_receiver?.branch_name ?? `#${data.branch_receiver_id}`;

return (
  <section className="space-y-6 p-6">
    <div className="flex items-center justify-between">
      <Title as="h1" className="text-2xl font-semibold">
        Solicitud #{data.requisition_no}
      </Title>

      <div className="flex items-center gap-3">
        <span className={`inline-flex items-center gap-2 rounded-full px-2 py-0.5 text-sm ${statusPillClasses(data.status)}`}>
          <span className="inline-block size-2.5 rounded-full bg-current/60" />
          {data.status}
        </span>

        {/* === ACCIONES: sólo si la vista de origen es "recibidas" === */}
        {canModerate && (() => {
          const isEnviada = data.status === 'Enviada';
          const isAutorizada = data.status === 'Autorizada';
          const isListaParaRecoger = data.status === 'Lista para recoger';
          const isCompletada = data.status === 'Completada';
          const isAnulada = data.status === 'Cancelada';
          const showAnular = !isCompletada && !isAnulada;

          return (
            <>
              {isEnviada && (
                <Link
                  href={{
                    pathname: `/request/${data.request_id}/authorize`,
                    query: { view: originView || undefined }, // preserva el origen
                  }}
                  className="inline-flex"
                >
                  <Button variant="solid">Autorizar</Button>
                </Link>
              )}

              {(isAutorizada || isListaParaRecoger) && <p>Marcar como: </p>}

              {isAutorizada && (
                <Button variant="solid" onClick={() => setConfirmReadyOpen(true)}>
                  Lista para entrega
                </Button>
              )}

              {(isAutorizada || isListaParaRecoger) && (
                <Button
                  variant="solid"
                  onClick={() => {
                    setCompleteErr(null);
                    const existing = data.delivery_date
                      ? parseLocalDateOnly(data.delivery_date) ?? new Date(data.delivery_date)
                      : null;
                    const fallback = existing ? formatInputDate(existing) : '';
                    setDeliveryDate(fallback);
                    setConfirmCompleteOpen(true);
                  }}
                >
                  Completada
                </Button>
              )}

              {showAnular && (
                <Button
                  color="danger"
                  variant="solid"
                  className="ms-2"
                  onClick={() => setConfirmDeactivateOpen(true)}
                >
                  Anular
                </Button>
              )}
            </>
          );
        })()}

        {/* Botón volver según la vista de origen */}
      </div>
    </div>
    {/* === Modales de confirmación (Ready / Deactivate) === */}
    <ConfirmActionModal
      open={confirmReadyOpen}
      onClose={() => setConfirmReadyOpen(false)}
      onConfirm={handleReady}
      title="Marcar como 'Lista para entrega'"
      description="¿Deseas marcar esta solicitud como Lista para entrega?"
      confirmText="Sí, marcar"
      cancelText="Volver"
      loading={completing}
      overlayClass={OVERLAY_SEDES}
      backdropBlur="none"
    />

    <ConfirmActionModal
      open={confirmDeactivateOpen}
      onClose={() => setConfirmDeactivateOpen(false)}
      onConfirm={handleDeactivate}
      title="Anular solicitud"
      description="Esta acción anulará la solicitud. ¿Deseas continuar?"
      confirmText="Sí, anular"
      cancelText="Volver"
      loading={completing}
      overlayClass={OVERLAY_SEDES}
      backdropBlur="none"
    />

    <ConfirmActionModal
      open={confirmCompleteOpen}
      onClose={() => setConfirmCompleteOpen(false)}
      onConfirm={handleConfirmComplete}
      title="Confirmar completado"
      description="Selecciona la fecha que se registrará como entrega al completar esta solicitud."
      confirmText="Sí, completar"
      cancelText="Volver"
      loading={completing}
      overlayClass={OVERLAY_SEDES}
      backdropBlur="none"
      confirmDisabled={!deliveryDate}
    >
      <DatePicker
        inputProps={{
          label: 'Fecha de entrega',
        }}
        placeholderText="Seleccionar fecha"
        selected={deliveryDate ? parseLocalDateOnly(deliveryDate) ?? new Date(deliveryDate) : null}
        onChange={(d: Date | null) => setDeliveryDate(d ? formatInputDate(d) : '')}
      />
      <p className="text-xs text-gray-500">
        La fecha seleccionada se guardará como entrega al completar la solicitud.
      </p>
      {completeErr && <p className="text-xs text-rose-600">{completeErr}</p>}
    </ConfirmActionModal>

    {/* Resumen */}
    <div className="grid grid-cols-1 gap-4 rounded-md border border-gray-200/70 bg-white p-4 @container md:grid-cols-2 lg:grid-cols-3">
      <div className="space-y-1">
        <div className="text-xs text-gray-500">Fecha de emisión</div>
        <div className="font-medium">{formatDateEs(data.issue_date)}</div>
      </div>
      <div className="space-y-1">
        <div className="text-xs text-gray-500">Fecha de recepción</div>
        <div className="font-medium">{formatDateEs(data.receipt_date)}</div>
      </div>
      <div className="space-y-1">
        <div className="text-xs text-gray-500">Fecha de entrega</div>
        <div className="font-medium">{formatDateEs(data.delivery_date)}</div>
      </div>
      <div className="space-y-1">
        <div className="text-xs text-gray-500">Sede emisora</div>
        <div className="font-medium">{senderName}</div>
      </div>
      <div className="space-y-1">
        <div className="text-xs text-gray-500">Sede receptora</div>
        <div className="font-medium">{receiverName}</div>
      </div>
    </div>

    {/* Ítems solicitados (tabla llamativa) */}
    <div className="rounded-lg border border-gray-200/80 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b bg-gray-50 px-4 py-3">
        <h3 className="text-base font-semibold text-gray-800">Ítems solicitados</h3>
        <span className="inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-medium text-gray-700">
          Ítems: {data.request_details?.length ?? 0}
        </span>
      </div>

      {!data.request_details || data.request_details.length === 0 ? (
        <div className="px-4 py-6 text-center text-sm text-gray-500">
          Sin ítems registrados en esta solicitud.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm text-gray-700">
            <thead className="border-b bg-gray-100 text-left text-gray-600">
              <tr>
                <th className="px-4 py-2 font-semibold">#</th>
                <th className="px-4 py-2 font-semibold">Nombre del insumo</th>
                <th className="px-4 py-2 font-semibold text-right">Cant. solicitada</th>
                <th className="px-4 py-2 font-semibold text-right">Cant. autorizada</th>
                {!hidePricesForEncargado && (
                  <>
                    <th className="px-4 py-2 font-semibold text-right">Precio unitario (Q)</th>
                    <th className="px-4 py-2 font-semibold text-right">Subtotal (Q)</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.request_details.map((d, i) => {
                const rq = toNum(d.requested_quantity);
                const aq = toNum(d.authorized_quantity);
                const up = toNum(d.unit_price);
                const sub = toNum(d.subtotal) || (aq > 0 ? aq * up : rq * up);
                return (
                  <tr
                    key={`req-item-${i}`}
                    className={`transition hover:bg-gray-50 ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50/40'}`}
                  >
                    <td className="px-4 py-2 text-gray-500">{i + 1}</td>
                    <td className="px-4 py-2 font-medium text-gray-800">
                      {d.supply?.supply_name ?? 'Insumo no especificado'}
                    </td>
                    <td className="px-4 py-2 text-right">{rq || '—'}</td>
                    <td className="px-4 py-2 text-right">{aq || '—'}</td>
                    {!hidePricesForEncargado && (
                      <>
                        <td className="px-4 py-2 text-right">{up ? money(up) : '—'}</td>
                        <td className="px-4 py-2 text-right">{money(sub)}</td>
                      </>
                    )}
                  </tr>
                );
              })}
            </tbody>
            {!hidePricesForEncargado && (
              <tfoot>
                <tr className="border-t bg-gray-50">
                  <td className="px-4 py-2" colSpan={5}>
                    <div className="text-right font-semibold">Total</div>
                  </td>
                  <td className="px-4 py-2 text-right font-semibold">
                    {money(
                      (data.request_details ?? []).reduce((acc, d) => {
                        const rq = toNum(d.requested_quantity);
                        const aq = toNum(d.authorized_quantity);
                        const up = toNum(d.unit_price);
                        const sub = toNum(d.subtotal) || (aq > 0 ? aq * up : rq * up);
                        return acc + sub;
                      }, 0)
                    )}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      )}
    </div>
  </section>
);

}
