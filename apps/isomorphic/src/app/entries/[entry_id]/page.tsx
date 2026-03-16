'use client';

import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useParams, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Button, Title, Badge } from 'rizzui';
import { useAuth } from '@/contexts/AuthContext';
import { PiArrowLeftDuotone, PiWarningCircleDuotone, PiXBold, PiCheckCircleDuotone } from 'react-icons/pi';
import { EntryService, type Entry } from '@/services/entryService';
import EntryBatches from '@/app/entries/components/entryBatches';

/* utils fecha/dinero */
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
const money = (n: number) => `Q ${Number.isFinite(n) ? n.toFixed(2) : '0.00'}`;

function toFlag(v: Entry['status']): 0 | 1 {
  if (v === 1 || v === true || String(v) === '1' || String(v) === 'true') return 1;
  return 0;
}
function normalizeEntry(e: Entry | null): Entry | null {
  if (!e) return e;
  return { ...e, status: toFlag(e.status) };
}

function StatusPill({ value }: { value: Entry['status'] }) {
  const active = toFlag(value) === 1;
  return (
    <span className={`inline-flex items-center gap-2 rounded-full px-2 py-0.5 text-sm ${active ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
      <span className={`inline-block size-2.5 rounded-full ${active ? 'bg-emerald-600' : 'bg-rose-600'}`} />
      {active ? 'Activo' : 'Anulado'}
    </span>
  );
}

/* Modal por portal => siempre al frente */
function ModalBase({
  open, onClose, children, size = 'md',
}: { open: boolean; onClose: () => void; children: React.ReactNode; size?: 'sm' | 'md' | 'lg' }) {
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
  const maxW = size === 'sm' ? 'max-w-md' : size === 'lg' ? 'max-w-2xl' : 'max-w-xl';

  return createPortal(
    <div className="fixed inset-0 z-[2147483647]">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className={`absolute left-1/2 top-1/2 w-[92vw] -translate-x-1/2 -translate-y-1/2 rounded-xl bg-white p-5 shadow-2xl ${maxW}`} role="dialog" aria-modal="true">
        {children}
      </div>
    </div>,
    document.body
  );
}

export default function EntryDetailPage() {
  const routeParams = useParams<{ id?: string; entry_id?: string }>();
  const searchParams = useSearchParams();
  const idStr = routeParams?.id ?? routeParams?.entry_id ?? searchParams.get('id') ?? '';
  const entryId = Number.parseInt(idStr, 10);

  const [loading, setLoading] = useState(true);
  const [entry, setEntry] = useState<Entry | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [successOpen, setSuccessOpen] = useState(false);

  // auth / role visibility: hide price related columns and totals for 'Encargado de bodega'
  // while auth is resolving, hide prices to avoid a flash
  const { user, loading: authLoading } = useAuth();
  const roleName = (user as any)?.role_name ?? (user as any)?.role ?? null;
  const normalizedRole = typeof roleName === 'string' ? roleName.toLowerCase() : '';
  const branchId = Number((user as any)?.branch_id);
  const showEntryPriceAuxCentral = normalizedRole === 'auxiliar de bodega' && branchId === 1;
  const hidePriceInfo = authLoading
    ? true
    : ['encargado de bodega', 'auxiliar de bodega'].includes(normalizedRole) && !showEntryPriceAuxCentral;

  async function fetchExact(id: number) {
    const byId = await EntryService.getById(id);
    if (byId) return normalizeEntry(byId);
    const listAll = await EntryService.list();
    const exact = listAll.find((e) => Number(e.entry_id) === Number(id)) ?? null;
    if (exact) return normalizeEntry(exact);
    throw new Error(`No se encontró la entrada #${id}.`);
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setErr(null);
        if (!Number.isFinite(entryId)) throw new Error('URL inválida: falta el id de entrada.');
        const exact = await fetchExact(entryId);
        if (cancelled) return;
        setEntry(exact);
      } catch (e: any) {
        if (cancelled) return;
        setErr(e?.message || 'No fue posible cargar la entrada.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [entryId]);

  const total = useMemo(() => {
    const t = Number(entry?.total);
    return Number.isFinite(t) ? t : 0;
  }, [entry]);

  const handleCancel = async () => {
    try {
      if (!entry) return;
      await EntryService.cancel(entry.entry_id);
      setEntry((prev) => (prev ? { ...prev, status: 0 } : prev));
      setConfirmOpen(false);
      setSuccessOpen(true);
      try {
        const fresh = await fetchExact(entry.entry_id);
        setEntry(fresh);
      } catch {}
    } catch (e: any) {
      let backendMsg = e?.response?.data?.message || e?.message || 'No fue posible anular la entrada.';
      setConfirmOpen(false);
      setErr(backendMsg);
    }
  };

  if (loading) return <div className="p-6">Cargando…</div>;
  if (err)
    return (
      <section className="space-y-4 p-6">
        <div className="flex items-center justify-between">
          <Title as="h1" className="text-2xl font-semibold">Detalle de entrada</Title>
          <Link href="/entries/dashboard/tableEntry" className="inline-flex">
            <Button variant="outline"><PiArrowLeftDuotone className="me-2 size-[18px]" /> Volver</Button>
          </Link>
        </div>
        <div className="rounded-md border border-rose-200 bg-rose-50 p-4 text-rose-700">{err}</div>
      </section>
    );
  if (!entry) return null;

  const active = toFlag(entry.status) === 1;

  return (
    <section className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <Title as="h1" className="text-2xl font-semibold">Listado de solicitudes de la entrada #{entry.entry_id}</Title>
        <div className="flex items-center gap-3">
          <StatusPill value={entry.status} />
          <Link href="/entries/dashboard/tableEntry" className="inline-flex">
            <Button variant="outline"><PiArrowLeftDuotone className="me-2 size-[18px]" /> Volver</Button>
          </Link>
          {active && (
            <Button variant="flat" className="bg-rose-100 text-rose-700 hover:bg-rose-200" onClick={() => setConfirmOpen(true)}>
              Anular entrada
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-md border border-gray-200/70 bg-white p-4 @container md:grid-cols-2">
        <div className="space-y-1">
          <div className="text-xs text-gray-500">Fecha</div>
          <div className="font-medium">{formatDateEs(entry.entry_date)}</div>
        </div>
        <div className="space-y-1">
          <div className="text-xs text-gray-500">Documento de referencia</div>
          <div className="font-medium">{entry.reference_document || '—'}</div>
        </div>
        <div className="space-y-1">
          <div className="text-xs text-gray-500">Sede</div>
          <div className="font-medium">{entry.branch?.branch_name || '—'}</div>
        </div>
        {!hidePriceInfo && (
          <div className="space-y-1">
            <div className="text-xs text-gray-500">Total</div>
            <div className="font-semibold">{money(total)}</div>
          </div>
        )}
      </div>

      {/* Detalle sin ID Detalle ni Código de lote */}
      <div className="rounded-md border border-gray-200/70 bg-white">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <h3 className="text-base font-semibold">Detalle de ítems</h3>
          <Badge variant="outline">Ítems: {entry.entry_details?.length ?? 0}</Badge>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left">
              <tr>
                <th className="px-4 py-2 font-medium text-gray-600">Insumo</th>
                <th className="px-4 py-2 font-medium text-gray-600">División</th>
                {showEntryPriceAuxCentral && (
                  <th className="px-4 py-2 font-medium text-gray-600">Precio (Q)</th>
                )}
                <th className="px-4 py-2 font-medium text-gray-600">Cantidad</th>
                {!hidePriceInfo && !showEntryPriceAuxCentral && (
                  <>
                    <th className="px-4 py-2 font-medium text-gray-600">Precio (Q)</th>
                    <th className="px-4 py-2 font-medium text-gray-600">Subtotal (Q)</th>
                  </>
                )}
                <th className="px-4 py-2 font-medium text-gray-600">Vence</th>
              </tr>
            </thead>
            <tbody>
              {(entry.entry_details ?? []).map((d, index) => {
                const qty = Number(d.unit_quantity);
                const price = Number(d.entry_price);
                const sub = Number.isFinite(qty) && Number.isFinite(price) ? qty * price : 0;
                const rowKey = d.entry_detail_id
                  ? `detail-${d.entry_detail_id}`
                  : `detail-${d.supply_id ?? 'na'}-${d.batch_code ?? 'na'}-${index}`;
                return (
                  <tr key={rowKey} className="border-t">
                    <td className="px-4 py-2">{d.supply?.supply_name ?? `#${d.supply_id}`}</td>
                    <td className="px-4 py-2">{d.supply?.division?.division_name ?? '—'}</td>
                    {showEntryPriceAuxCentral && (
                      <td className="px-4 py-2">{money(price)}</td>
                    )}
                    <td className="px-4 py-2">{qty}</td>
                    {!hidePriceInfo && !showEntryPriceAuxCentral && (
                      <>
                        <td className="px-4 py-2">{money(price)}</td>
                        <td className="px-4 py-2">{money(sub)}</td>
                      </>
                    )}
                    <td className="px-4 py-2">{formatDateEs(d.expiration_date || undefined)}</td>
                  </tr>
                );
              })}
            </tbody>
            {!hidePriceInfo && (
              <tfoot>
                <tr className="border-t bg-gray-50">
                  <td className="px-4 py-2" colSpan={3}></td>
                  <td className="px-4 py-2 font-semibold">{money(total)}</td>
                  <td className="px-4 py-2"></td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* Lotes por entrada */}
      <EntryBatches entryId={entry.entry_id} />

      {/* Modales (portal) */}
      <ModalBase open={confirmOpen} onClose={() => setConfirmOpen(false)}>
        <div className="flex items-start gap-3">
          <div className="mt-1 rounded-lg bg-amber-50 p-2"><PiWarningCircleDuotone className="size-6 text-amber-600" /></div>
          <div className="flex-1">
            <div className="flex items-start justify-between">
              <h3 className="text-lg font-semibold">Confirmar anulación</h3>
              <button onClick={() => setConfirmOpen(false)} className="text-gray-500 hover:text-gray-700">
                <PiXBold className="size-5" />
              </button>
            </div>
            <p className="mt-1 text-sm text-gray-600">¿Deseas anular esta entrada? Se revertirá el stock y se marcarán inactivos los lotes y movimientos.</p>
            <div className="mt-5 flex items-center justify-end gap-3">
              <Button variant="outline" onClick={() => setConfirmOpen(false)}>Cancelar</Button>
              <Button onClick={handleCancel}>Sí, anular</Button>
            </div>
          </div>
        </div>
      </ModalBase>

      <ModalBase open={successOpen} onClose={() => setSuccessOpen(false)} size="sm">
        <div className="flex items-start gap-3">
          <div className="mt-1 rounded-lg bg-emerald-50 p-2"><PiCheckCircleDuotone className="size-6 text-emerald-600" /></div>
          <div className="flex-1">
            <div className="flex items-start justify-between">
              <h3 className="text-lg font-semibold">Entrada anulada</h3>
              <button onClick={() => setSuccessOpen(false)} className="text-gray-500 hover:text-gray-700">
                <PiXBold className="size-5" />
              </button>
            </div>
            <p className="mt-1 text-sm text-gray-600">El estado se actualizó correctamente.</p>
            <div className="mt-5 flex items-center justify-end gap-3">
              <Button variant="outline" onClick={() => setSuccessOpen(false)}>Cerrar</Button>
            </div>
          </div>
        </div>
      </ModalBase>
    </section>
  );
}
