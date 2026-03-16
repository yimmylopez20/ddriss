'use client';

import { useEffect, useRef, useState } from 'react';
import { PiXBold } from 'react-icons/pi';
import { Controller, SubmitHandler } from 'react-hook-form';
import { z } from 'zod';
import { Form } from '@core/ui/form';
import { Input, Button, ActionIcon, Title } from 'rizzui';
import { useModal } from '@/app/shared/modal-views/use-modal-user';
import { UserService } from '@/services/userService';
import { RolService, Rol } from '@/services/rolService';
import { useAuth } from '@/contexts/AuthContext';

import BranchComboBox from '@/components/inputs/BranchComboBox';

const CENTRAL_BRANCH_ID = 1 as const;
const CENTRAL_ONLY_ROLES = [1, 2, 3] as const;
const TYPE_FILTER_ROLES = [4] as const;
const ALLOWED_TYPE_FOR_FILTER_ROLES = 2 as const;

export const createUserSchema = z.object({
  names: z.string().trim().min(1, 'Este campo es obligatorio.'),
  last_names: z.string().trim().min(1, 'Este campo es obligatorio.'),
  phone: z
    .string()
    .trim()
    .regex(/^\d{8}$/, 'Teléfono inválido. Debe tener exactamente 8 dígitos numéricos.'),
  email: z.string().trim().email('Correo electrónico inválido.'),
  username: z
    .string()
    .trim()
    .min(7, 'El usuario debe tener al menos 7 caracteres.')
    .regex(
      /^[a-zA-Z0-9._-]+$/,
      'El usuario solo puede contener letras, números, puntos, guiones y guiones bajos (sin espacios).'
    ),
  password: z.string().optional(),
  role_id: z.number().min(1, 'Selecciona un rol válido.'),
  branch_id: z.number().min(1, 'Selecciona una sede válida.'),
});

export const createUserSchemaNoBranch = z.object({
  names: z.string().trim().min(1, 'Este campo es obligatorio.'),
  last_names: z.string().trim().min(1, 'Este campo es obligatorio.'),
  phone: z
    .string()
    .trim()
    .regex(/^\d{8}$/, 'Teléfono inválido. Debe tener exactamente 8 dígitos numéricos.'),
  email: z.string().trim().email('Correo electrónico inválido.'),
  username: z
    .string()
    .trim()
    .min(6, 'El usuario debe tener al menos 6 caracteres.')
    .regex(
      /^[a-zA-Z0-9._-]+$/,
      'El usuario solo puede contener letras, números, puntos, guiones y guiones bajos (sin espacios).'
    ),
  password: z.string().optional(),
  role_id: z.number().min(1, 'Selecciona un rol válido.'),
  branch_id: z.number().optional(),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;

export const editUserSchema = z.object({
  names: z.string().trim().min(1, 'Este campo es obligatorio.'),
  last_names: z.string().trim().min(1, 'Este campo es obligatorio.'),
  phone: z
    .string()
    .trim()
    .regex(/^\d{8}$/, 'Teléfono inválido. Debe tener exactamente 8 dígitos numéricos.'),
  email: z.string().trim().email('Correo electrónico inválido.'),
  username: z.string().trim().optional(),
  password: z.string().optional(),
  role_id: z.number().min(1, 'Selecciona un rol válido.'),
  branch_id: z.number().min(1, 'Selecciona una sede válida.'),
});

type Props = {
  onCreated?: () => void;
  userToEdit?: Partial<CreateUserInput> & { user_id: number };
};

type Status = 'idle' | 'checking' | 'free' | 'taken';

export default function CreateUser({ onCreated, userToEdit }: Props) {
  const { closeModal } = useModal();

  const { user: currentUser } = useAuth();
  const isWarehouseManager =
    (currentUser as any)?.role_name === 'Encargado de bodega' ||
    Number((currentUser as any)?.role_id) === 4;
  const managerBranchId = Number((currentUser as any)?.branch_id ?? CENTRAL_BRANCH_ID);

  const initialRoleId = Number(userToEdit?.role_id ?? 0);

  const [reset, setReset] = useState<Partial<CreateUserInput>>({
    names: userToEdit?.names ?? '',
    last_names: userToEdit?.last_names ?? '',
    phone: userToEdit?.phone ?? '',
    email: (userToEdit?.email ?? '').toLowerCase(),
    username: (userToEdit?.username ?? '').toLowerCase(),
    password: userToEdit ? undefined : '',
    role_id: userToEdit?.role_id ?? 0,
    branch_id:
      userToEdit?.branch_id ?? (isWarehouseManager ? managerBranchId : 0),
  });

  const [isLoading, setLoading] = useState(false);
  const [generalErr, setGeneralErr] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);
  const [tempPassword, setTempPassword] = useState<string | null>(null);
  const [visibleSeconds, setVisibleSeconds] = useState<number>(0);
  const [isCentralOnly, setIsCentralOnly] = useState(() =>
    CENTRAL_ONLY_ROLES.some((role) => role === initialRoleId)
  );
  const [branchTypeFilter, setBranchTypeFilter] = useState<number | number[] | undefined>(() =>
    TYPE_FILTER_ROLES.some((role) => role === initialRoleId)
      ? ALLOWED_TYPE_FOR_FILTER_ROLES
      : undefined
  );

  const [roles, setRoles] = useState<Rol[]>([]);
  const [loadingLookups, setLoadingLookups] = useState(true);
  const rolOptions = roles.map((r) => ({ value: r.role_id, label: r.role_name ?? '' }));

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoadingLookups(true);
        const rolesRes = await RolService.getAll();
        if (!mounted) return;
        setRoles(rolesRes.filter((x) => Number.isFinite(x.role_id) && x.role_name));
      } catch (e: any) {
        if (!mounted) return;
        setGeneralErr(e?.message || 'Error cargando catálogos.');
      } finally {
        if (mounted) setLoadingLookups(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const roleId = Number(userToEdit?.role_id ?? 0);
    setIsCentralOnly(CENTRAL_ONLY_ROLES.some((role) => role === roleId));
    setBranchTypeFilter(
      TYPE_FILTER_ROLES.some((role) => role === roleId)
        ? ALLOWED_TYPE_FOR_FILTER_ROLES
        : undefined
    );
  }, [userToEdit?.role_id]);

  useEffect(() => {
    if (!visibleSeconds) return;
    const t = setInterval(() => {
      setVisibleSeconds((s) => {
        if (s <= 1) {
          setTempPassword(null);
          closeModal();
          clearInterval(t);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [visibleSeconds, closeModal]);

  if (loadingLookups) return <div>Cargando catálogos…</div>;

  const validationSchemaToUse = userToEdit?.user_id
    ? (editUserSchema as any)
    : isWarehouseManager
    ? (createUserSchemaNoBranch as any)
    : (createUserSchema as any);

  const onSubmit: SubmitHandler<CreateUserInput> = async (data, methods?: any) => {
    setGeneralErr(null);
    setOkMsg(null);

    const payload = {
      ...data,
      email: data.email.trim().toLowerCase(),
      username: (data.username ?? '').trim().toLowerCase(),
      phone: data.phone.trim(),
      names: data.names.trim(),
      last_names: data.last_names.trim(),
      role_id: Number(data.role_id),
      branch_id: Number(data.branch_id),
    };

    try {
      setLoading(true);

      const excludeId = userToEdit?.user_id;
      const { usernameTaken, emailTaken } = await UserService.checkAvailability({
        username: payload.username,
        email: payload.email,
        excludeUserId: excludeId,
      });

      if (!excludeId) {
        if (usernameTaken) {
          (methods ?? {}).setError?.('username', { message: 'Ese nombre de usuario ya existe.' });
          throw new Error('Ese nombre de usuario ya existe.');
        }
      }
      if (emailTaken) {
        (methods ?? {}).setError?.('email', { message: 'Ese email ya está en uso.' });
        throw new Error('Ese email ya está en uso.');
      }

      if (userToEdit?.user_id) {
        const editPayload = { ...payload } as any;
        if (!editPayload.password) delete editPayload.password;
        if (typeof editPayload.username !== 'undefined') delete editPayload.username;
        if (!editPayload.role_id || editPayload.role_id === 0) delete editPayload.role_id;
        if (!editPayload.branch_id || editPayload.branch_id === 0) delete editPayload.branch_id;

        const updated = await UserService.update(userToEdit.user_id, editPayload);
        setOkMsg('Usuario actualizado exitosamente.');
        try {
          window.dispatchEvent(new CustomEvent('users:updated', { detail: { user: updated } }));
        } catch {}
      } else {
        const createPayload = { ...payload } as any;
        if (!createPayload.password) delete createPayload.password;
        if (isWarehouseManager) delete createPayload.branch_id;

        const { user: createdUser, tempPassword: tpass } = await UserService.create(createPayload);
        setOkMsg('Usuario creado exitosamente.');
        try {
          window.dispatchEvent(new CustomEvent('users:updated', { detail: { user: createdUser } }));
        } catch {}
        let showedTemp = false;
        if (tpass) {
          setTempPassword(tpass);
          setVisibleSeconds(20);
          showedTemp = true;
        }
        setReset({
          names: '',
          last_names: '',
          phone: '',
          email: '',
          username: '',
          password: '',
          role_id: 0,
          branch_id: isWarehouseManager ? managerBranchId : 0,
        });
        setIsCentralOnly(false);
        setBranchTypeFilter(undefined);
        if (onCreated) onCreated();
        if (!showedTemp) setTimeout(() => closeModal(), 600);
      }
    } catch (err: any) {
      setGeneralErr(err?.message || 'Error guardando usuario.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Form<CreateUserInput>
      resetValues={reset}
      onSubmit={onSubmit}
      validationSchema={validationSchemaToUse}
      className="grid grid-cols-1 gap-6 p-6 @container md:grid-cols-2 [&_.rizzui-input-label]:font-medium [&_.rizzui-input-label]:text-gray-900"
    >
      {(fp) => (
        <CreateUserInner
          formProps={fp}
          userToEdit={userToEdit}
          isWarehouseManager={isWarehouseManager}
          ui={{
            generalErr,
            okMsg,
            tempPassword,
            visibleSeconds,
            setVisibleSeconds,
            setTempPassword,
            closeModal,
            isLoading,
          }}
          roleUi={{
            rolOptions,
            isCentralOnly,
            branchTypeFilter,
            setBranchTypeFilter,
            setIsCentralOnly,
            managerBranchId,
          }}
        />
      )}
    </Form>
  );
}

/** ---------- Componente hijo con hooks en top-level (cumple rules-of-hooks) ---------- */
type FormPropsBag = {
  register: any;
  setValue: any;
  control: any;
  setError: any;
  clearErrors: any;
  watch: any;
  formState: { errors: any };
};

function CreateUserInner({
  formProps,
  userToEdit,
  isWarehouseManager,
  ui,
  roleUi,
}: {
  formProps: FormPropsBag;
  userToEdit?: Partial<CreateUserInput> & { user_id: number } | undefined;
  isWarehouseManager: boolean;
  ui: {
    generalErr: string | null;
    okMsg: string | null;
    tempPassword: string | null;
    visibleSeconds: number;
    setVisibleSeconds: React.Dispatch<React.SetStateAction<number>>;
    setTempPassword: React.Dispatch<React.SetStateAction<string | null>>;
    closeModal: () => void;
    isLoading: boolean;
  };
  roleUi: {
    rolOptions: { value: number; label: string }[];
    isCentralOnly: boolean;
    branchTypeFilter: number | number[] | undefined;
    setBranchTypeFilter: React.Dispatch<React.SetStateAction<number | number[] | undefined>>;
    setIsCentralOnly: React.Dispatch<React.SetStateAction<boolean>>;
    managerBranchId: number;
  };
}) {
  const {
    register,
    setValue,
    control,
    setError,
    clearErrors,
    watch,
    formState: { errors },
  } = formProps;

  const {
    generalErr,
    okMsg,
    tempPassword,
    visibleSeconds,
    setVisibleSeconds,
    setTempPassword,
    closeModal,
    isLoading,
  } = ui;

  const {
    rolOptions,
    isCentralOnly,
    branchTypeFilter,
    setBranchTypeFilter,
    setIsCentralOnly,
    managerBranchId,
  } = roleUi;

  const [usernameStatus, setUsernameStatus] = useState<Status>('idle');
  const [emailStatus, setEmailStatus] = useState<Status>('idle');
  const [usernameHelp, setUsernameHelp] = useState('');
  const [emailHelp, setEmailHelp] = useState('');
  const userCheckSeq = useRef(0);
  const emailCheckSeq = useRef(0);

  const wUsername = watch('username');
  const wEmail = watch('email');

  useEffect(() => {
    const val = (wUsername ?? '').toString();
    const norm = val.toLowerCase().replace(/\s+/g, '');
    if (val !== norm) setValue('username', norm, { shouldValidate: false });
  }, [wUsername, setValue]);

  useEffect(() => {
    const val = (wEmail ?? '').toString();
    const norm = val.toLowerCase().trim();
    if (val !== norm) setValue('email', norm, { shouldValidate: false });
  }, [wEmail, setValue]);

  useEffect(() => {
    if (userToEdit?.user_id) return; 
    const val = (wUsername ?? '').trim();
    if (!val) {
      setUsernameStatus('idle');
      setUsernameHelp('');
      clearErrors('username');
      return;
    }
    setUsernameStatus('checking');
    setUsernameHelp('Verificando usuario…');

    const mySeq = ++userCheckSeq.current;
    const t = setTimeout(async () => {
      try {
        const taken = await UserService.isUsernameTaken(val);
        if (mySeq !== userCheckSeq.current) return;
        if (taken) {
          setUsernameStatus('taken');
          setUsernameHelp('Ese nombre de usuario ya existe');
        } else {
          setUsernameStatus('free');
          setUsernameHelp('Usuario disponible.');
          clearErrors('username');
        }
      } catch {
        setUsernameStatus('idle');
        setUsernameHelp('');
      }
    }, 400);

    return () => clearTimeout(t);
  }, [wUsername, clearErrors, userToEdit?.user_id]);

  useEffect(() => {
    const val = (wEmail ?? '').trim();
    if (!val) {
      setEmailStatus('idle');
      setEmailHelp('');
      clearErrors('email');
      return;
    }
    setEmailStatus('checking');
    setEmailHelp('Verificando email…');

    const mySeq = ++emailCheckSeq.current;
    const t = setTimeout(async () => {
      try {
        const taken = await UserService.isEmailTaken(val, {
          excludeUserId: userToEdit?.user_id,
        });
        if (mySeq !== emailCheckSeq.current) return;
        if (taken) {
          setEmailStatus('taken');
          setEmailHelp('Ese email ya está en uso.');
        } else {
          setEmailStatus('free');
          setEmailHelp('Email disponible.');
          clearErrors('email');
        }
      } catch {
        setEmailStatus('idle');
        setEmailHelp('');
      }
    }, 400);

    return () => clearTimeout(t);
  }, [wEmail, clearErrors, userToEdit?.user_id]);

  return (
    <>
      {generalErr && <div className="col-span-full text-red-600">{generalErr}</div>}
      {okMsg && <div className="col-span-full text-green-600">{okMsg}</div>}

      <div className="col-span-full flex items-center justify-between">
        <Title as="h4" className="font-semibold">
          {userToEdit ? 'Editar Usuario' : 'Agregar Nuevo Usuario'}
        </Title>
        <ActionIcon size="sm" variant="text" onClick={closeModal}>
          <PiXBold className="h-auto w-5" />
        </ActionIcon>
      </div>

      {/* Campos base */}
      <Input
        label="Nombres *"
        placeholder="Ingrese los nombres del usuario"
        {...register('names')}
        className="col-span-full md:col-span-1"
        error={errors.names?.message}
      />

      <Input
        label="Apellidos *"
        placeholder="Ingrese los apellidos del usuario"
        {...register('last_names')}
        className="col-span-full md:col-span-1"
        error={errors.last_names?.message}
      />

      <Input
        label="Teléfono *"
        placeholder="Ingrese el teléfono del usuario"
        {...register('phone')}
        inputMode="numeric"
        className="col-span-full md:col-span-1"
        error={errors.phone?.message}
        onChange={(e) => {
          const onlyDigits = e.target.value.replace(/\D/g, '').slice(0, 8);
          setValue('phone', onlyDigits);
        }}
      />

      <div className="col-span-full md:col-span-1">
        <Input
          type="email"
          label="Email *"
          placeholder="Ingrese el email del usuario"
          {...register('email')}
          error={errors.email?.message}
        />
        {!!emailHelp && (
          <p
            className={
              'mt-1 text-xs ' +
              (emailStatus === 'taken'
                ? 'text-red-600'
                : emailStatus === 'free'
                ? 'text-green-600'
                : 'text-gray-500')
            }
          >
            {emailHelp}
          </p>
        )}
      </div>

      <div className="col-span-full md:col-span-1">
        <Input
          label="Usuario *"
          placeholder="Ingrese el nombre de usuario"
          {...register('username')}
          error={errors.username?.message}
          disabled={!!userToEdit?.user_id}
        />
        {!userToEdit?.user_id && !!usernameHelp && (
          <p
            className={
              'mt-1 text-xs ' +
              (usernameStatus === 'taken'
                ? 'text-red-600'
                : usernameStatus === 'free'
                ? 'text-green-600'
                : 'text-gray-500')
            }
          >
            {usernameHelp}
          </p>
        )}
      </div>

      {userToEdit?.user_id && (
        <Input
          type={'password' as any}
          label="Contraseña"
          placeholder="No se puede cambiar aquí"
          {...register('password')}
          className="col-span-full md:col-span-1"
          error={errors.password?.message}
          disabled
        />
      )}

      <Controller
        name="role_id"
        control={control}
        render={({ field: { name, onChange, value } }) => {
          const handleRoleChange = (roleId: number) => {
            onChange(roleId);

            const currentBranch = Number(watch('branch_id') ?? 0);
            const desiredManagerBranch = managerBranchId || CENTRAL_BRANCH_ID;

            if (CENTRAL_ONLY_ROLES.includes(roleId)) {
              setIsCentralOnly(true);
              setBranchTypeFilter(undefined);
              if (currentBranch !== CENTRAL_BRANCH_ID) {
                setValue('branch_id', CENTRAL_BRANCH_ID, {
                  shouldDirty: true,
                  shouldValidate: true,
                });
              }
              try {
                clearErrors('branch_id');
              } catch {}
              return;
            }

            setIsCentralOnly(false);

            if (TYPE_FILTER_ROLES.includes(roleId)) {
              setBranchTypeFilter(ALLOWED_TYPE_FOR_FILTER_ROLES);
              if (isWarehouseManager) {
                if (currentBranch !== desiredManagerBranch) {
                  setValue('branch_id', desiredManagerBranch, {
                    shouldDirty: true,
                    shouldValidate: true,
                  });
                }
                try {
                  clearErrors('branch_id');
                } catch {}
              } else if (currentBranch !== 0) {
                setValue('branch_id', 0, {
                  shouldDirty: true,
                  shouldValidate: true,
                });
              }
              return;
            }

            setBranchTypeFilter(undefined);
            if (isWarehouseManager) {
              if (currentBranch !== desiredManagerBranch) {
                setValue('branch_id', desiredManagerBranch, {
                  shouldDirty: true,
                  shouldValidate: true,
                });
              }
              try {
                clearErrors('branch_id');
              } catch {}
            } else if (currentBranch === CENTRAL_BRANCH_ID) {
              setValue('branch_id', 0, {
                shouldDirty: true,
                shouldValidate: true,
              });
            }
          };

          return (
            <div className="col-span-full md:col-span-1">
              <label className="mb-1 block text-[13px] font-medium text-gray-900">Rol *</label>
              <select
                className="h-10 w-full rounded-md border border-gray-300 px-3 text-sm"
                name={name}
                value={value ?? 0}
                onChange={(e) => handleRoleChange(Number(e.target.value))}
              >
                <option value={0}>Seleccione un rol…</option>
                {rolOptions.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
              {errors.role_id?.message ? (
                <p className="mt-1 text-xs text-rose-600">{errors.role_id?.message}</p>
              ) : (
                <p className="mt-1 text-xs text-gray-500">Asigna el rol del usuario.</p>
              )}
            </div>
          );
        }}
      />

      {!isWarehouseManager && (
        <Controller
          name="branch_id"
          control={control}
          render={({ field: { value, onChange } }) => (
            <div className="col-span-full md:col-span-1">
              <label className="mb-1 block text-[13px] font-medium text-gray-900">Sede *</label>

              {isCentralOnly ? (
                <>
                  <Input value="Bodega Central" disabled className="col-span-full md:col-span-1" />
                  <input type="hidden" value={CENTRAL_BRANCH_ID} {...(register('branch_id') as any)} />
                  <p className="mt-1 text-xs text-black-600">
                    Este rol solo puede asignarse a la sede Bodega Central.
                  </p>
                </>
              ) : (
                <>
                  <BranchComboBox
                    value={value ? Number(value) : ''}
                    onChange={(id) => onChange(id || 0)}
                    placeholder="Nombre de la sede…"
                    activos
                    className="w-full"
                    inputClassName="h-10 w-full"
                    dropdownClassName="min-w-[22rem] max-w-[34rem]"
                    limit={25}
                    branchTypeFilter={branchTypeFilter}
                  />
                  {branchTypeFilter !== undefined ? (
                    <p className="mt-1 text-xs text-black-600">Asigne la sede a la que pertenece</p>
                  ) : errors.branch_id?.message ? (
                    <p className="mt-1 text-xs text-rose-600">{errors.branch_id?.message}</p>
                  ) : (
                    <p className="mt-1 text-xs text-gray-500">Busca y selecciona la sede del usuario.</p>
                  )}
                </>
              )}
            </div>
          )}
        />
      )}

      <div className="col-span-full flex items-center justify-end gap-4">
        <Button variant="outline" onClick={closeModal} className="w-full @xl:w-auto">
          Cancelar
        </Button>
        <Button
          type="submit"
          isLoading={isLoading}
          className="w-full @xl:w-auto"
          disabled={usernameStatus === 'taken' || emailStatus === 'taken'}
        >
          {userToEdit ? 'Guardar cambios' : 'Crear Usuario'}
        </Button>
      </div>

      {tempPassword && (
        <div className="col-span-full mt-4">
          <div className="rounded-md border p-4 bg-yellow-50">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-yellow-800">Contraseña temporal</div>
                <div className="mt-2 font-mono text-lg text-gray-900">{tempPassword}</div>
                <div className="mt-1 text-xs text-gray-600">
                  Se ocultará en {visibleSeconds}s. Cópiala y compártela al empleado.
                </div>
              </div>
              <div className="flex flex-col items-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => navigator.clipboard?.writeText(tempPassword).catch(() => {})}
                >
                  Copiar
                </Button>
                <Button
                  onClick={() => {
                    setTempPassword(null);
                    setVisibleSeconds(0);
                    closeModal();
                  }}
                >
                  Listo
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
