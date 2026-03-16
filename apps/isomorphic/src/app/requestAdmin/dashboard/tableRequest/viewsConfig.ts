export type RequestViewId = 'generales' | 'recibidas';

export type RequestFixedFilters = {
  status?: 'Autorizada' | 'Completada' | 'Lista para recoger' | 'Enviada' | 'Revisada' | 'Cancelada';
  branch_sender_id?: number;
  branch_receiver_id?: number;
  startDate?: string;
  endDate?: string;
  bodega_central?: boolean;          
};

export type FiltersUI = {
  showSender: boolean;
  showReceiver: boolean;
  allowCentralToggle?: boolean;
};

export type RequestView = {
  id: RequestViewId;
  label: string;
  fixedFilters?: RequestFixedFilters;
  showFilters?: boolean;
  filtersUI: FiltersUI;
};

export function getRequestViews(): RequestView[] {
  const generales: RequestView = {
    id: 'generales',
    label: 'Solicitudes generales',
    showFilters: true,
    filtersUI: { showSender: true, showReceiver: true, allowCentralToggle: false },
  };

  const recibidas: RequestView = {
    id: 'recibidas',
    label: 'Solicitudes recibidas (Bodega Central)',
    showFilters: true,
    fixedFilters: { branch_sender_id: 1 },
    filtersUI: { showSender: false, showReceiver: true, allowCentralToggle: false },
  };

  return [generales, recibidas];
}
