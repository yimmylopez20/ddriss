'use client';

import { PiPlusBold } from 'react-icons/pi';
import { useModal } from '@/app/shared/modal-views/use-modal-user';
import { Button, type ButtonProps } from 'rizzui';
import cn from '@core/utils/class-names';

interface ModalButtonProps extends ButtonProps {
  label?: string;
  className?: string;
  customSize?: number;
  icon?: React.ReactNode;
  view: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl'; // Tamaño del modal
  overlayClass?: string; // Overlay blur/transparencia
}

export default function ModalButton({
  label = 'Add New',
  className,
  customSize = 500,
  view,
  icon = <PiPlusBold className="me-1.5 h-[17px] w-[17px]" />,
  size,
  overlayClass,
  ...rest
}: ModalButtonProps) {
  const { openModal } = useModal();

  return (
    <Button
      className={cn(
        'mt-5 w-full text-xs capitalize @lg:w-auto sm:text-sm lg:mt-0',
        className
      )}
      onClick={() =>
        openModal({
          view,
          customSize,
          size, // ahora se pasa
          overlayClass, // ahora se pasa
        })
      }
      {...rest}
    >
      {icon}
      {label}
    </Button>
  );
}