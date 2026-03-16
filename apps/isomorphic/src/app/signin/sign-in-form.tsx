'use client';

import Link from 'next/link';
import { useState } from 'react';
import { SubmitHandler } from 'react-hook-form';
import { useRouter } from 'next/navigation';
import { PiArrowRightBold } from 'react-icons/pi';
import { Password, Button, Input } from 'rizzui';
import { Form } from '@core/ui/form';
import { loginSchema, LoginSchema } from '@/validators/login.schema';
import { useAuth } from '@/contexts/AuthContext';

import ResultModal from '@/app/request/dashboard/components/resultModal';
const OVERLAY_SEDES = 'bg-black/50 backdrop-blur-sm';

const initialValues: LoginSchema = {
  username: '',
  password: '',
  rememberMe: true,
};

function getApiErrorMessage(err: unknown) {
  const e = err as any;
  const msg =
    e?.response?.data?.message ||
    e?.message ||
    'Usuario o contraseña incorrectos.';
  const status = e?.response?.status;
  if (status === 401 || status === 400) {
    return 'Usuario o contraseña incorrectos.';
  }
  return msg;
}

export default function SignInForm() {
  const { login } = useAuth();
  const router = useRouter();

  const [reset, setReset] = useState({});
  const [errorOpen, setErrorOpen] = useState({ open: false, msg: '' });

  const onSubmit: SubmitHandler<LoginSchema> = async (data) => {
    try {
      const res = await login(data.username, data.password);
      if (!res?.mustChangePassword) router.push('/');
    } catch (error) {
      const msg = getApiErrorMessage(error);
      setErrorOpen({ open: true, msg });
    }
  };

  return (
    <>
      <ResultModal
        open={errorOpen.open}
        onClose={() => setErrorOpen({ open: false, msg: '' })}
        type="error"
        title="Error al iniciar sesión"
        message={errorOpen.msg || 'Usuario o contraseña incorrectos.'}
        overlayClass={OVERLAY_SEDES}
        backdropBlur="none" 
      />

      <Form<LoginSchema>
        validationSchema={loginSchema}
        resetValues={reset}
        onSubmit={onSubmit}
        useFormProps={{ defaultValues: initialValues }}
      >
        {({ register, formState: { errors, isSubmitting } }) => (
          <div className="space-y-5">
            <Input
              type="text"
              size="lg"
              label="Usuario"
              placeholder="Ingresa tu usuario"
              className="[&>label>span]:font-medium"
              inputClassName="text-sm"
              {...register('username')}
              error={errors.username?.message}
            />
            <Password
              label="Contraseña"
              placeholder="Ingresa tu contraseña"
              size="lg"
              className="[&>label>span]:font-medium"
              inputClassName="text-sm"
              {...register('password')}
              error={errors.password?.message}
            />

            <Button className="w-full" type="submit" size="lg" disabled={isSubmitting}>
              <span>{isSubmitting ? 'Ingresando…' : 'Iniciar Sesión'}</span>
              <PiArrowRightBold className="ms-2 mt-0.5 h-5 w-5" />
            </Button>
          </div>
        )}
      </Form>
    </>
  );
}