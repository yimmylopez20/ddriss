'use client';

import { Button } from 'rizzui';
import { PiCheckCircleDuotone, PiXCircleDuotone, PiXBold } from 'react-icons/pi';
import ModalBase, { BackdropBlur } from '@/app/request/dashboard/components/modalBase';

export default function ResultModal({
  open,
  onClose,
  type = 'success',
  title,
  message,
  size = 'sm',
  overlayClass,          // NUEVO
  backdropBlur = 'md',   // NUEVO
}: {
  open: boolean;
  onClose: () => void;
  type?: 'success' | 'error';
  title: string;
  message?: string;
  size?: 'sm' | 'md' | 'lg';
  overlayClass?: string;         // NUEVO
  backdropBlur?: BackdropBlur;   // NUEVO
}) {
  const isSuccess = type === 'success';
  const BadgeIcon = isSuccess ? PiCheckCircleDuotone : PiXCircleDuotone;
  const badgeCls = isSuccess ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600';

  return (
    <ModalBase open={open} onClose={onClose} size={size} overlayClass={overlayClass} backdropBlur={backdropBlur}>
      <div className="flex items-start gap-3">
        <div className={`mt-1 rounded-lg p-2 ${badgeCls}`}>
          <BadgeIcon className="size-6" />
        </div>
        <div className="flex-1">
          <div className="flex items-start justify-between">
            <h3 className="text-lg font-semibold">{title}</h3>
            <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
              <PiXBold className="size-5" />
            </button>
          </div>
          {message ? <p className="mt-1 text-sm text-gray-600">{message}</p> : null}
          <div className="mt-5 flex items-center justify-end gap-3">
            <Button variant="outline" onClick={onClose}>Cerrar</Button>
          </div>
        </div>
      </div>
    </ModalBase>
  );
}
