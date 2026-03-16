'use client';

import { useEffect, useMemo, useState } from 'react';
import { Button, Flex, Input, Text } from 'rizzui';
import { DemandAverageService, type DemandAverage } from '@/services/demandAverageService';
import { BranchService } from '@/services/branchService';
import SupplyComboBox from '@/components/inputs/SupplyComboBox';

type Props = {
  mode: 'create';
  onSuccess: (saved: DemandAverage) => void;
  onCancel: () => void;
  submitLabel?: string;
};

type Option = { label: string; value: number };

export default function DemandAverageForm(props: Props) {
  const [branches, setBranches] = useState<{ branch_id: number; branch_name: string }[]>([]);

  const [form, setForm] = useState({
    supply_id: 0,
    branch_id: 0,
    averageStr: '',
  });

  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const bList = await BranchService.getAllFiltered({ activos: true });
        if (!mounted) return;

        setBranches(bList.map((b: any) => ({ branch_id: b.branch_id, branch_name: b.branch_name })));
      } catch (e: any) {
        if (!mounted) return;
        setErr(e?.message || 'Error cargando combos');
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const branchOptions: Option[] = useMemo(
    () => branches.map((b) => ({ label: b.branch_name, value: b.branch_id })),
    [branches]
  );

  const branchDisplay = (selectedValue: number) =>
    branchOptions.find((o) => o.value === selectedValue)?.label || '';

  const onBranchChange = (next: any) =>
    setForm((f) => ({
      ...f,
      branch_id: Number(typeof next === 'object' && next !== null ? next.value : next ?? 0),
    }));

  const INTEGER_ONLY = /^\d*$/; 

  const onAverageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(',', '.');
    if (raw === '' || INTEGER_ONLY.test(raw)) {
      setForm((f) => ({ ...f, averageStr: raw }));
    }
  };

  const validate = () => {
    if (!form.supply_id) return 'Seleccione un insumo';
    if (form.averageStr === '') return 'Ingrese un promedio válido';
    const n = Number(form.averageStr);
    if (!Number.isFinite(n) || n < 0) {
      return 'El promedio debe ser un número entero >= 0';
    }
    return null;
  };

  const submit = async () => {
    const v = validate();
    if (v) {
      setErr(v);
      return;
    }
    try {
      setLoading(true);
      setErr(null);

      const payloadAuto = {
        ...(form.branch_id ? { branch_id: Number(form.branch_id) } : {}),
        data: [
          {
            supply_id: Number(form.supply_id),
            average: Number(form.averageStr),
          },
        ],
      };

      await DemandAverageService.createAutomatic(payloadAuto);

      const list = await DemandAverageService.getAll({
        supply_id: Number(form.supply_id),
        ...(form.branch_id ? { branch_id: Number(form.branch_id) } : {}),
        active: true,
      });

      const saved =
        list.find(
          (row) =>
            Number(row.supply_id) === Number(form.supply_id) &&
            (form.branch_id ? Number(row.branch_id) === Number(form.branch_id) : true)
        ) ||
        ({
          average_id: 0,
          average: Number(form.averageStr),
          estado: 1,
          supply_id: Number(form.supply_id),
          branch_id: Number(form.branch_id || 0),
        } as DemandAverage);

      props.onSuccess(saved);
    } catch (e: any) {
      setErr(e?.message || 'No se pudo guardar el promedio');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid gap-4">
      {err && <Text className="text-red-dark">{err}</Text>}

      {/* Insumo */}
      <div className="grid gap-2">
        <Text className="font-medium">Insumo</Text>
        <SupplyComboBox
          value={form.supply_id ? Number(form.supply_id) : ''}
          onChange={(id) =>
            setForm((prev) => ({
              ...prev,
              supply_id: typeof id === 'number' ? id : 0,
            }))
          }
          activos
          placeholder="Buscar insumo…"
          className="w-full"
          dropdownClassName="max-h-64"
        />
      </div>

      {/* Promedio */}
      <div className="grid gap-2">
        <Text className="font-medium">Promedio</Text>
        <Input
          type="text"
          inputMode="numeric"
          placeholder="0"
          value={form.averageStr}
          onChange={onAverageChange}
        />
        <Text className="text-xs text-gray-500">Solo números enteros</Text>
      </div>

      <Flex justify="end" gap="3" className="pt-2">
        <Button variant="flat" onClick={props.onCancel} disabled={loading}>
          Cancelar
        </Button>
        <Button onClick={submit} isLoading={loading}>
          {props.submitLabel || 'Crear promedio'}
        </Button>
      </Flex>
    </div>
  );
}
