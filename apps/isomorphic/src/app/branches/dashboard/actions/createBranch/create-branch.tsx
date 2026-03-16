'use client';

import { useEffect, useRef, useState } from 'react';
import { Controller, SubmitHandler } from 'react-hook-form';
import { z } from 'zod';
import { Form } from '@core/ui/form';
import { Input, Button, ActionIcon, Title, Select } from 'rizzui';
import { PiXBold } from 'react-icons/pi';

import { BranchService, type Branch } from '@/services/branchService';
import { CatalogService, type BranchType, type Municipality } from '@/services/catalogoService';
import { useModal } from '@/app/shared/modal-views/use-modal-user';

const createBranchSchema = z.object({
  branch_name: z.string().trim().min(1, 'Requerido'),
  representative_name: z.string().trim().min(1, 'Requerido'),
  representative_phone: z.string().trim().regex(/^\d{8}$/, 'Debe tener 8 dígitos'),
  municipality_id: z.number().min(1, 'Selecciona un municipio'),
  branch_type_id: z.number().min(1, 'Selecciona tipo de sede'),
});

type CreateInput = z.infer<typeof createBranchSchema>;

type Props = {
  mode?: 'branch' | 'district';
  branchToEdit?: Partial<CreateInput> & Pick<Branch, 'branch_id' | 'branch_type_id'>;
};

export default function CreateBranch({ mode = 'branch', branchToEdit }: Props) {
  const { closeModal } = useModal?.() ?? { closeModal: () => {} };

  const [types, setTypes] = useState<BranchType[]>([]);
  const [munis, setMunis] = useState<Municipality[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [generalErr, setGeneralErr] = useState<string | null>(null);
  const [isLoading, setLoading] = useState(false);

  const isEditing = !!branchToEdit?.branch_id;
  const isDistrictMode = mode === 'district' || Number(branchToEdit?.branch_type_id) === 2;

  const setErrorRef = useRef<
    ((name: keyof CreateInput, error: { type: string; message?: string }) => void) | null
  >(null);

  const initialTypeId =
    isDistrictMode
      ? 2
      : [1, 2].includes(Number(branchToEdit?.branch_type_id ?? 0))
      ? 0
      : (branchToEdit?.branch_type_id ?? 0);

  const [reset, setReset] = useState<Partial<CreateInput>>({
    branch_name: branchToEdit?.branch_name ?? '',
    representative_name: branchToEdit?.representative_name ?? '',
    representative_phone: branchToEdit?.representative_phone ?? '',
    municipality_id: branchToEdit?.municipality_id ?? 0,
    branch_type_id: initialTypeId,
  });

  useEffect(() => {
    (async () => {
      try {
        setCatalogLoading(true);
        const [bt, mm] = await Promise.all([
          CatalogService.getBranchTypes(),
          CatalogService.getMunicipalities(),
        ]);
        setTypes(bt);
        setMunis(mm);
      } catch (e: any) {
        setGeneralErr(e?.message || 'Error cargando catálogos');
      } finally {
        setCatalogLoading(false);
      }
    })();
  }, []);

  const onSubmit: SubmitHandler<CreateInput> = async (data) => {
    setGeneralErr(null);

    if (!isDistrictMode && [1, 2].includes(Number(data.branch_type_id))) {
      setErrorRef.current?.('branch_type_id', {
        type: 'manual',
        message: 'El tipo seleccionado no es válido para crear una sede.',
      });
      return;
    }

    const payload: CreateInput = {
      ...data,
      branch_name: data.branch_name.trim(),
      representative_name: data.representative_name.trim(),
      representative_phone: data.representative_phone.trim(),
      municipality_id: Number(data.municipality_id),
      branch_type_id: isDistrictMode ? 2 : Number(data.branch_type_id),
    };

    try {
      setLoading(true);

      if (isEditing) {
        const updated = await BranchService.update(branchToEdit!.branch_id!, payload);
        window.dispatchEvent(new CustomEvent('branches:updated', { detail: { branch: updated } }));
      } else {
        const created = await BranchService.create(payload as any);
        window.dispatchEvent(new CustomEvent('branches:updated', { detail: { branch: created } }));
        setReset({
          branch_name: '',
          representative_name: '',
          representative_phone: '',
          municipality_id: 0,
          branch_type_id: isDistrictMode ? 2 : 0,
        });
      }

      setTimeout(() => closeModal(), 250);
    } catch (e: any) {
      const status = e?.response?.status;
      const serverMsg: string | undefined =
        e?.response?.data?.message || e?.message || undefined;

      const duplicateDistrict =
        status === 400 &&
        typeof serverMsg === 'string' &&
        serverMsg.toLowerCase().includes('ya existe una bodega distrital');

      if (duplicateDistrict) {
        setErrorRef.current?.('municipality_id', {
          type: 'manual',
          message: 'Ya existe una bodega distrital para este municipio.',
        });
        setGeneralErr(null);
      } else {
        setGeneralErr(
          serverMsg ||
            (isDistrictMode ? 'Error al crear el distrito' : 'Error al crear la sede')
        );
      }
    } finally {
      setLoading(false);
    }
  };

  if (catalogLoading) return <div>Cargando catálogos…</div>;

  const rawTypeOptions = types.map((t) => ({ value: t.branch_type_id, label: t.branch_type }));
  const typeOptions = isDistrictMode
    ? rawTypeOptions
    : rawTypeOptions.filter((t) => ![1, 2].includes(Number(t.value)));

  const muniOptions = munis.map((m) => ({ value: m.municipality_id, label: m.municipality }));

  return (
    <Form<CreateInput>
      resetValues={reset}
      onSubmit={onSubmit}
      validationSchema={createBranchSchema}
      className="grid grid-cols-1 gap-6 p-6 @container md:grid-cols-2"
    >
      {({ register, setValue, control, setError, formState: { errors } }) => {
        // Guardar setError en un ref para usarlo en catch
        if (!setErrorRef.current) setErrorRef.current = setError;

        return (
          <>
            {generalErr && <div className="col-span-full text-red-600">{generalErr}</div>}

            <div className="col-span-full flex items-center justify-between">
              <Title as="h4" className="font-semibold">
                {isEditing
                  ? isDistrictMode
                    ? 'Editar Distrito'
                    : 'Editar Sede'
                  : isDistrictMode
                  ? 'Crear Distrito'
                  : 'Crear Sede'}
              </Title>
              <ActionIcon size="sm" variant="text" onClick={closeModal}>
                <PiXBold className="h-auto w-5" />
              </ActionIcon>
            </div>

            <Input
              label="Nombre *"
              placeholder={isDistrictMode ? 'Ej. Bodega Distrital Almolonga' : 'Ej. Sede Zona 1'}
              {...register('branch_name')}
              className="col-span-full md:col-span-2"
              error={errors.branch_name?.message}
            />

            <Input
              label="Representante *"
              placeholder="Nombre del representante"
              {...register('representative_name')}
              className="col-span-full md:col-span-1"
              error={errors.representative_name?.message}
            />

            <Input
              label="Teléfono *"
              placeholder="8 dígitos"
              inputMode="numeric"
              {...register('representative_phone')}
              onChange={(e) => {
                const only = e.target.value.replace(/\D/g, '').slice(0, 8);
                setValue('representative_phone', only);
              }}
              className="col-span-full md:col-span-1"
              error={errors.representative_phone?.message}
            />

            <Controller
              name="municipality_id"
              control={control}
              render={({ field: { name, onChange, value } }) => (
                <Select
                  label="Municipio *"
                  options={muniOptions}
                  value={value ?? 0}
                  onChange={onChange}
                  name={name}
                  className="col-span-full md:col-span-1"
                  error={errors.municipality_id?.message}
                  getOptionValue={(o) => o.value}
                  displayValue={(v: number) => muniOptions.find((o) => o.value === v)?.label ?? ''}
                  dropdownClassName="!z-[2] !max-h-60 !w-full overflow-auto rounded-md border bg-white shadow-md"
                  inPortal={false}
                />
              )}
            />

            <Controller
              name="branch_type_id"
              control={control}
              render={({ field: { name, onChange, value } }) => (
                <Select
                  label="Tipo de sede *"
                  options={typeOptions}
                  value={isDistrictMode ? 2 : (value ?? 0)}
                  onChange={isDistrictMode ? undefined : onChange}
                  name={name}
                  className="col-span-full md:col-span-1"
                  error={errors.branch_type_id?.message}
                  getOptionValue={(o) => o.value}
                  displayValue={(v: number) =>
                    isDistrictMode
                      ? 'Bodega Distrital'
                      : typeOptions.find((o) => o.value === v)?.label ?? ''
                  }
                  dropdownClassName="!z-[2] !max-h-60 !w-full overflow-auto rounded-md border bg-white shadow-md"
                  inPortal={false}
                  disabled={isDistrictMode}
                />
              )}
            />

            <div className="col-span-full flex items-center justify-end gap-4">
              <Button variant="outline" onClick={closeModal} className="w-full @xl:w-auto">
                Cancelar
              </Button>
              <Button type="submit" isLoading={isLoading} className="w-full @xl:w-auto">
                {isEditing ? 'Guardar cambios' : 'Crear'}
              </Button>
            </div>
          </>
        );
      }}
    </Form>
  );
}
