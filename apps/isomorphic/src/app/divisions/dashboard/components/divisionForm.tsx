'use client';

import { useEffect, useMemo, useState } from 'react';
import { Button, Input, Textarea } from 'rizzui';
import { DivisionService, type Division } from '@/services/divisionService';

type Props = {
  mode: 'create' | 'edit';
  initial?: Division | null;
  onSuccess: (saved: Division) => void;
  onCancel?: () => void;
  submitLabel?: string;
};

type FormState = {
  division_name: string;
  division_description: string;
};

export default function DivisionForm({
  mode,
  initial,
  onSuccess,
  onCancel,
  submitLabel,
}: Props) {
  const [form, setForm] = useState<FormState>({
    division_name: '',
    division_description: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (mode === 'edit' && initial) {
      setForm({
        division_name: initial.division_name ?? '',
        division_description: initial.division_description ?? '',
      });
    }
  }, [mode, initial]);

  const canSubmit = useMemo(
    () => !!form.division_name.trim(),
    [form.division_name]
  );

  const update = <K extends keyof FormState>(k: K, v: FormState[K]) =>
    setForm((s) => ({ ...s, [k]: v }));

  const handleSubmit = async () => {
    try {
      setSubmitting(true);
      setErr(null);

      const payload = {
        division_name: form.division_name.trim(),
        division_description: form.division_description.trim() || undefined,
      };

      const saved =
        mode === 'edit' && initial
          ? await DivisionService.update(initial.division_id, payload)
          : await DivisionService.create(payload);

      onSuccess(saved);
    } catch (e: any) {
      setErr(e?.message || 'No se pudo guardar la división');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6">
      {/* Nombre */}
      <div>
        <label className="mb-1 block text-sm font-medium">Nombre de la división</label>
        <Input
          placeholder="Ej. Material médico-quirúrgico"
          value={form.division_name}
          onChange={(e) => update('division_name', e.target.value)}
        />
      </div>

      {/* Descripción */}
      <div>
        <label className="mb-1 block text-sm font-medium">Descripción</label>
        <Textarea
          placeholder="Descripción (opcional)"
          rows={4}
          value={form.division_description}
          onChange={(e) => update('division_description', e.target.value)}
        />
      </div>

      {err && (
        <div className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">
          {err}
        </div>
      )}

      {/* Footer */}
      <div className="mt-2 flex flex-col-reverse gap-4 sm:flex-row sm:justify-end">
        {onCancel && (
          <Button variant="outline" onClick={onCancel} disabled={submitting} className="w-full sm:w-auto">
            Cancelar
          </Button>
        )}
        <Button onClick={handleSubmit} disabled={!canSubmit || submitting} className="w-full sm:w-auto">
          {submitLabel ?? (mode === 'edit' ? 'Guardar cambios' : 'Crear división')}
        </Button>
      </div>
    </div>
  );
}
