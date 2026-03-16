'use client';

import { Button } from 'rizzui';
import { PiWarningCircleDuotone, PiXBold } from 'react-icons/pi';
import ModalBase, { BackdropBlur } from '@/app/request/dashboard/components/modalBase';

export default function WarningModal({
  open,
  onClose,
  title = 'Advertencia',
  message = 'Debes ingresar un insumo válido antes de agregar otro.',
  acceptText = 'Aceptar',
  size = 'sm',
  overlayClass,
  backdropBlur = 'md',
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  message?: string;
  acceptText?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  overlayClass?: string;
  backdropBlur?: BackdropBlur;
}) {
  return (
    <ModalBase open={open} onClose={onClose} size={size} overlayClass={overlayClass} backdropBlur={backdropBlur}>
      <div className="flex items-start gap-3">
        <div className="mt-1 rounded-lg bg-amber-50 p-2">
          <PiWarningCircleDuotone className="size-6 text-amber-600" />
        </div>

        <div className="flex-1">
          <div className="flex items-start justify-between">
            <h3 className="text-lg font-semibold">{title}</h3>
            <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
              <PiXBold className="size-5" />
            </button>
          </div>

          <p className="mt-1 text-sm text-gray-600">{message}</p>

          <div className="mt-5 flex items-center justify-end">
            <Button onClick={onClose}>{acceptText}</Button>
          </div>
        </div>
      </div>
    </ModalBase>
  );
}
