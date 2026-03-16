export type RequestViewId = 'enviadas' | 'recibidas';

export type RequestFixedFilters = {
  status?: 'Autorizada' | 'Completada' | 'Lista para recoger' | 'Enviada' | 'Revisada' | 'Cancelada';
  branch_sender_id?: number;
  branch_receiver_id?: number;
  startDate?: string;
  endDate?: string;
  receivedFromCentral?: boolean;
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
  const enviados: RequestView = {
    id: 'enviadas',
    label: 'Mis solicitudes enviadas',
    showFilters: true,
    filtersUI: { showSender: false, showReceiver: false, allowCentralToggle: false },
    fixedFilters: { receivedFromCentral: true }, 
  };

  const recibidas: RequestView = {
    id: 'recibidas',
    label: 'Mis solicitudes recibidas',
    showFilters: true,
    filtersUI: { showSender: false, showReceiver: true, allowCentralToggle: false },
  };

  return [enviados, recibidas];
}
