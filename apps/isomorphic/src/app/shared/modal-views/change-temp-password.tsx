"use client";

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { useModal } from '@/app/shared/modal-views/use-modal-user';
import { changeOwnPassword } from '@/services/authService';
import { UserService } from '@/services/userService';
import { PiXBold } from 'react-icons/pi';
import { Input, Button, ActionIcon, Title } from 'rizzui';

const changePasswordSchema = z
  .object({
    newPassword: z.string().min(7, 'La contraseña debe tener al menos 7 caracteres'),
    confirmPassword: z.string().min(1),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Las contraseñas no coinciden',
  });

type ChangePasswordForm = z.infer<typeof changePasswordSchema>;

export default function ChangeTempPassword({ tempToken }: { tempToken?: string }) {
  const { closeModal } = useModal();
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ChangePasswordForm>({ resolver: zodResolver(changePasswordSchema) });

  const onSubmit = async (data: ChangePasswordForm) => {
    setLoading(true);
    try {   
      if (tempToken) {
        // cast to any because the service object type may not reflect this helper in some builds
        await (UserService as any).changeTempPassword(tempToken, data.newPassword);
      } else {
        await changeOwnPassword(data.newPassword);
      }
      toast.success('Contraseña actualizada correctamente');
      closeModal();
      window.location.replace('/signin');
    } catch (err: any) {
      console.error('Error changing temp password', err);
      toast.error(err?.message || err?.response?.data?.message || 'Error al cambiar contraseña');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 p-6 @container md:grid-cols-2">
      <div className="col-span-full flex items-center justify-between">
        <Title as="h4" className="font-semibold">Cambiar contraseña temporal</Title>
        <ActionIcon size="sm" variant="text" onClick={closeModal}>
          <PiXBold className="h-auto w-5" />
        </ActionIcon>
      </div>

      <p className="col-span-full text-sm text-muted-foreground">Debes cambiar tu contraseña temporal antes de continuar.</p>

      <form onSubmit={handleSubmit(onSubmit)} className="col-span-full grid grid-cols-1 gap-4">
        <Input
          type={'password' as any}
          label="Nueva contraseña"
          placeholder="Nueva contraseña"
          {...register('newPassword')}
          error={errors.newPassword?.message}
        />

        <Input
          type={'password' as any}
          label="Confirmar contraseña"
          placeholder="Confirmar contraseña"
          {...register('confirmPassword')}
          error={errors.confirmPassword?.message}
        />

        <div className="col-span-full flex items-center justify-end gap-4">
          <Button variant="outline" onClick={closeModal} className="w-full @xl:w-auto">
            Cancelar
          </Button>
          <Button type="submit" isLoading={loading} className="w-full @xl:w-auto">
            Cambiar contraseña
          </Button>
        </div>
      </form>
    </div>
  );
}
