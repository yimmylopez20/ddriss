'use client';

import { useEffect, useMemo, useState } from 'react';
import { Button, Input, Select, Textarea } from 'rizzui';
import { SupplyService, type Supply } from '@/services/supplyService';

type Option = { value: number; label: string };

type Props = {
  mode: 'create' | 'edit';
  initial?: Supply | null;
  divisions: Option[];
  onSuccess: (saved: Supply) => void;
  onCancel?: () => void;
  submitLabel?: string;
};

type FormState = {
  supply_code: string;
  supply_name: string;
  supply_description: string;
  division_id: number | '';
};

type CodeStatus = 'idle' | 'checking' | 'free' | 'taken';

export default function SupplyForm({
  mode,
  initial,
  divisions,
  onSuccess,
  onCancel,
  submitLabel,
}: Props) {
  const [form, setForm] = useState<FormState>({
    supply_code: '',
    supply_name: '',
    supply_description: '',
    division_id: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const [codeStatus, setCodeStatus] = useState<CodeStatus>('idle');
  const [codeHelp, setCodeHelp] = useState<string>('');

  useEffect(() => {
    if (mode === 'edit' && initial) {
      setForm({
        supply_code: initial.supply_code ?? '',
        supply_name: initial.supply_name ?? '',
        supply_description: initial.supply_description ?? '',
        division_id:
          typeof initial.division_id === 'number'
            ? initial.division_id
            : Number.isFinite(Number(initial.division_id))
            ? Number(initial.division_id)
            : '',
      });
    }
  }, [mode, initial]);

  const setCode = (raw: string) => {
    const next = raw
      .normalize('NFKC')
      .toUpperCase()
      .replace(/\s+/g, '');
    update('supply_code', next);
  };

  useEffect(() => {
    const code = form.supply_code.trim();
    if (!code) {
      setCodeStatus('idle');
      setCodeHelp('');
      return;
    }

    setCodeStatus('checking');
    setCodeHelp('Verificando disponibilidad…');

    const t = setTimeout(async () => {
      try {
        const found = await SupplyService.search(code, { limit: 50 });
        const match = found.find(
          (s) =>
            s.supply_code?.toLowerCase() === code.toLowerCase() &&
            (mode !== 'edit' || !initial || s.supply_id !== initial.supply_id)
        );

        if (match) {
          setCodeStatus('taken');
          setCodeHelp('Este código ya existe.');
        } else {
          setCodeStatus('free');
          setCodeHelp('Código valido.');
        }
      } catch {
        setCodeStatus('idle');
        setCodeHelp('');
      }
    }, 400);

    return () => clearTimeout(t);
  }, [form.supply_code, mode, initial]);

  const update = <K extends keyof FormState>(k: K, v: FormState[K]) =>
    setForm((s) => ({ ...s, [k]: v }));

  const canSubmit = useMemo(
    () =>
      !!form.supply_code.trim() &&
      !!form.supply_name.trim() &&
      typeof form.division_id === 'number' &&
      codeStatus !== 'taken', 
    [form, codeStatus]
  );

  const handleSubmit = async () => {
    try {
      setSubmitting(true);
      setErr(null);

      const payload: Partial<Supply> = {
        supply_code: form.supply_code.trim(),
        supply_name: form.supply_name.trim(),
        supply_description: form.supply_description.trim() || undefined,
        division_id: form.division_id as number,
      };

      const saved =
        mode === 'edit' && initial
          ? await SupplyService.update(initial.supply_id, payload)
          : await SupplyService.create(payload);

      onSuccess(saved);
    } catch (e: any) {
      setErr(e?.message || 'No se pudo guardar el insumo');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      {/* Nombre */}
      <div className="md:col-span-1">
        <label className="mb-1 block text-sm font-medium">Nombre</label>
        <Input
          placeholder="Nombre del insumo"
          value={form.supply_name}
          onChange={(e) => update('supply_name', e.target.value)}
        />
      </div>

      {/* Código */}
      <div className="md:col-span-1">
        <label className="mb-1 block text-sm font-medium">Código</label>
        <Input
          placeholder="Código del insumo"
          value={form.supply_code}
          onChange={(e) => setCode(e.target.value)}
        />
        {!!codeHelp && (
          <p
            className={
              'mt-1 text-xs ' +
              (codeStatus === 'taken'
                ? 'text-red-600'
                : codeStatus === 'free'
                ? 'text-green-600'
                : 'text-gray-500')
            }
          >
            {codeHelp}
          </p>
        )}
      </div>

      {/* División */}
      <div className="md:col-span-2">
        <label className="mb-1 block text-sm font-medium">División</label>
        <Select
          placeholder="Selecciona una división…"
          options={divisions}
          value={form.division_id === '' ? '' : (form.division_id as number)}
          onChange={(v: any) => {
            const next = typeof v === 'object' && v ? (v as any).value : v;
            const num = Number(next);
            update('division_id', Number.isFinite(num) ? num : '');
          }}
          getOptionValue={(option: Option) => option.value}
          displayValue={(selected: number) =>
            divisions.find((opt) => opt.value === Number(selected))?.label ?? ''
          }
          inPortal={false}
          dropdownClassName="!z-[60]"
        />
      </div>

      {/* Descripción */}
      <div className="md:col-span-2">
        <label className="mb-1 block text-sm font-medium">Descripción</label>
        <Textarea
          placeholder="Descripción (opcional)"
          rows={4}
          value={form.supply_description}
          onChange={(e) => update('supply_description', e.target.value)}
        />
      </div>

      {err && (
        <div className="md:col-span-2 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">
          {err}
        </div>
      )}

      {/* Footer */}
      <div className="md:col-span-2 mt-2 flex flex-col-reverse gap-4 sm:flex-row sm:justify-end">
        {onCancel && (
          <Button
            variant="outline"
            onClick={onCancel}
            disabled={submitting}
            className="w-full sm:w-auto"
          >
            Cancelar
          </Button>
        )}
        <Button
          onClick={handleSubmit}
          disabled={!canSubmit || submitting}
          className="w-full sm:w-auto"
        >
          {submitLabel ?? (mode === 'edit' ? 'Guardar cambios' : 'Crear insumo')}
        </Button>
      </div>
    </div>
  );
}
