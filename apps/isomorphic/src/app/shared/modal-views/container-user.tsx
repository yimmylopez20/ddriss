'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { Modal } from '@core/modal-views/modal';
import { useModal } from '@/app/shared/modal-views/use-modal-user';

export default function GlobalModalCustom() {
  const { isOpen, view, closeModal, customSize, size, overlayClass } = useModal();
  const pathname = usePathname();
  useEffect(() => {
    closeModal();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={closeModal}
      customSize={customSize}
      size={size}
      overlayClassName={overlayClass ?? 'dark:bg-opacity-40 dark:backdrop-blur-lg'}
      containerClassName="dark:bg-gray-100"
      className="z-[9999] [&_.pointer-events-none]:overflow-visible"
    >
      {view}
    </Modal>
  );
}
