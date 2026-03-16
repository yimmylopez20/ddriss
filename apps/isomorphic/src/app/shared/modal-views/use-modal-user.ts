'use client';

import { atom, useAtomValue, useSetAtom } from 'jotai';
import { ModalSize } from 'rizzui';

type ModalTypes = {
  view: React.ReactNode;
  isOpen: boolean;
  customSize?: number;
  size?: ModalSize;
  overlayClass?: string; // <- agregado
};

const modalAtom = atom<ModalTypes>({
  isOpen: false,
  view: null,
  customSize: 320,
  size: 'sm',
  overlayClass: undefined, // <- agregado
});

export function useModal() {
  const state = useAtomValue(modalAtom);
  const setState = useSetAtom(modalAtom);
  const setStateSafe = (updater: (prev: typeof state) => Partial<typeof state>) => {
    // schedule the atom update in a microtask so it never runs during another component's render
    Promise.resolve().then(() => setState((prev) => ({ ...prev, ...updater(prev) })));
  };

  const openModal = ({ view, customSize, size, overlayClass }: { view: React.ReactNode; customSize?: number; size?: ModalSize; overlayClass?: string }) => {
    setStateSafe(() => ({ isOpen: true, view, customSize, size, overlayClass }));
  };

  const closeModal = () => {
    setStateSafe(() => ({ isOpen: false }));
  };

  return {
    ...state,
    openModal,
    closeModal,
  };
}