'use client';

import { atom, useAtomValue, useSetAtom } from 'jotai';
import { ModalSize } from 'rizzui';

type ModalTypes = {
  view: React.ReactNode;
  isOpen: boolean;
  customSize?: number;
  size?: ModalSize;
};

const modalAtom = atom<ModalTypes>({
  isOpen: false,
  view: null,
  customSize: 320,
  size: 'sm',
});

export function useModal() {
  const state = useAtomValue(modalAtom);
  const setState = useSetAtom(modalAtom);
  const setStateSafe = (updater: (prev: typeof state) => Partial<typeof state>) => {
    Promise.resolve().then(() => setState((prev) => ({ ...prev, ...updater(prev) })));
  };

  const openModal = (payload: { view: React.ReactNode; customSize?: number; size?: ModalSize }) => {
    setStateSafe(() => ({ isOpen: true, view: payload.view, customSize: payload.customSize, size: payload.size }));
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
