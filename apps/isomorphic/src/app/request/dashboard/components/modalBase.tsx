'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

export type BackdropBlur = 'none' | 'sm' | 'md' | 'lg' | 'xl';

export default function ModalBase({
  open,
  onClose,
  children,
  size = 'md',
  closeOnBackdrop = true,
  backdropBlur = 'md',
  overlayClass,
}: {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  closeOnBackdrop?: boolean;
  backdropBlur?: BackdropBlur;
  overlayClass?: string;
}) {
  const [mounted, setMounted] = useState(false);
  const [anim, setAnim] = useState<'in' | 'out'>('in');

  useEffect(() => setMounted(true), []);
  useEffect(() => { if (open) setAnim('in'); }, [open]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!mounted || !open) return null;

  const maxW =
    size === 'sm' ? 'max-w-md'
    : size === 'lg' ? 'max-w-2xl'
    : size === 'xl' ? 'max-w-3xl'
    : 'max-w-xl';

  const blurCls =
    backdropBlur === 'none' ? ''
      : backdropBlur === 'sm' ? 'backdrop-blur-sm'
      : backdropBlur === 'lg' ? 'backdrop-blur-lg'
      : backdropBlur === 'xl' ? 'backdrop-blur-xl'
      : 'backdrop-blur-md';

  const overlayBase = 'absolute inset-0 transition-opacity duration-200';
  const overlayState = anim === 'in' ? 'opacity-100' : 'opacity-0';

  const panelBase =
    'absolute left-1/2 top-1/2 w-[92vw] -translate-x-1/2 -translate-y-1/2 rounded-xl p-5 shadow-2xl transition-all duration-200';
  const panelState = anim === 'in' ? 'opacity-100 scale-100' : 'opacity-0 scale-95';

  const safeClose = () => {
    setAnim('out');
    setTimeout(onClose, 180);
  };

  const defaultOverlay = 'bg-black/50 backdrop-blur-sm';

  return createPortal(
    <div className="fixed inset-0 z-[2147483647]" role="dialog" aria-modal="true">
      <div
        className={`${overlayBase} ${overlayState} ${overlayClass ?? `${blurCls} ${defaultOverlay}`}`}
        onClick={closeOnBackdrop ? safeClose : undefined}
      />
      <div className={`${panelBase} ${panelState} ${maxW} bg-white dark:bg-neutral-900`}>
        {children}
      </div>
    </div>,
    document.body
  );
}
