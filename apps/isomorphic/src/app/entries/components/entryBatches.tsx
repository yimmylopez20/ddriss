'use client';

import { useEffect, useMemo, useState } from 'react';
import { Badge } from 'rizzui';
import { BatchService, type Batch } from '@/services/batchService';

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

export default function EntryBatches({ entryId }: { entryId: number }) {
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [rows, setRows] = useState<Batch[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setErr(null);
        const data = await BatchService.getAllFiltered({ entry_id: entryId });
        if (cancelled) return;
        setRows(data);
      } catch (e: any) {
        if (cancelled) return;
        setErr(e?.message || 'No fue posible cargar los lotes.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [entryId]);

  const count = useMemo(() => rows.length, [rows]);

  if (loading) return <div className="rounded-md border border-gray-200/70 bg-white p-4">Cargando lotes…</div>;
  if (err) return <div className="rounded-md border border-rose-200 bg-rose-50 p-4 text-rose-700">{err}</div>;

  return (
    <div className="rounded-md border border-gray-200/70 bg-white">
      <div className="flex items-center justify-between border-b px-4 py-3">
        <h3 className="text-base font-semibold">Lotes vinculados</h3>
        <Badge variant="outline">Lotes: {count}</Badge>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 text-left">
            <tr>
              <th className="px-4 py-2 font-medium text-gray-600">Código</th>
              <th className="px-4 py-2 font-medium text-gray-600">Insumo</th>
              <th className="px-4 py-2 font-medium text-gray-600">División</th>
              <th className="px-4 py-2 font-medium text-gray-600">Cantidad inicial</th>
              <th className="px-4 py-2 font-medium text-gray-600">Cantidad disponible</th>
              <th className="px-4 py-2 font-medium text-gray-600">Vence</th>
              <th className="px-4 py-2 font-medium text-gray-600">Estado</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((b) => (
              <tr key={b.batch_id} className="border-t">
                <td className="px-4 py-2">{b.batch_code}</td>
                <td className="px-4 py-2">{b.stock?.supply?.supply_name ?? `#${b.stock?.supply_id ?? '—'}`}</td>
                <td className="px-4 py-2">{b.stock?.supply?.division?.division_name ?? '—'}</td>
                <td className="px-4 py-2">{b.initial_quantity ?? '—'}</td>
                <td className="px-4 py-2">{b.remaining_quantity ?? '—'}</td>
                <td className="px-4 py-2">{formatDateEs(b.expiration_date ?? undefined)}</td>
                <td className="px-4 py-2">{b.status === 0 || b.status === false ? 'Inactivo' : 'Activo'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
