'use client';

import { Button } from 'rizzui';
import { PiWarningCircleDuotone, PiXBold } from 'react-icons/pi';
import { ReactNode } from 'react';
import ModalBase, { BackdropBlur } from '@/app/request/dashboard/components/modalBase';

export default function ConfirmActionModal({
  open,
  onClose,
  onConfirm,
  title = 'Confirmar',
  description = '¿Estás seguro?',
  confirmText = 'Confirmar',
  cancelText = 'Cancelar',
  loading = false,
  size = 'md',
  overlayClass,          // NUEVO
  backdropBlur = 'md',   // NUEVO
  children,
  confirmDisabled = false,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title?: string;
  description?: ReactNode;
  confirmText?: string;
  cancelText?: string;
  loading?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  overlayClass?: string;         // NUEVO
  backdropBlur?: BackdropBlur;   // NUEVO
  children?: ReactNode;
  confirmDisabled?: boolean;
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
          {description && (
            <div className="mt-1 text-sm text-gray-600">{description}</div>
          )}
          {children && <div className="mt-4 space-y-3 text-sm text-gray-700">{children}</div>}
          <div className="mt-5 flex items-center justify-end gap-3">
            <Button variant="outline" onClick={onClose} disabled={loading}>
              {cancelText}
            </Button>
            <Button onClick={onConfirm} isLoading={loading} disabled={loading || confirmDisabled}>
              {confirmText}
            </Button>
          </div>
        </div>
      </div>
    </ModalBase>
  );
}
