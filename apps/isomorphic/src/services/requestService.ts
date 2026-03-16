import { StringNullableChain } from 'lodash';
import api from './api';
import { ApiResponse } from '@/types/api';

export type RequestStatus =
  | 'Enviada'
  | 'Revisada'
  | 'Autorizada'
  | 'Lista para recoger'
  | 'Completada'
  | 'Cancelada';

export type BranchRef = {
  branch_id: number;
  branch_name: string;
} | null;

export type SupplyRef = {
  supply_id: number;
  supply_name: string;
};

export type RequestDetailLite = {
  request_detail_id: number;
  requested_quantity?: number | null;
  authorized_quantity?: number | null;
  unit_price?: string | number | null;
  subtotal?: string | number | null;
  supply_id?: number;              
  supply?: SupplyRef | null;
};

export type RequestItem = {
  request_id: number;
  requisition_no: string;
  issue_date: string;             
  receipt_date?: string | null;   
  delivery_date?: string | null;  
  status: RequestStatus;
  branch_receiver_id: number;
  branch_sender_id: number;
  createdAt?: string;
  updatedAt?: string;
  branch_sender?: BranchRef;
  branch_receiver?: BranchRef;
  request_details?: RequestDetailLite[];
};

export type RequestForm = {
  requisition_no: string;
  issue_date: string;
  status: string;
  branch_receiver_id: number;
  delivery_date?: string | null;
  details: {
    requested_quantity: number;
    authorized_quantity: number;
    supply_id: number
  }[];
}

export type SendForm = {
  requisition_no: string;
  issue_date: string;
  details: {
    requested_quantity: number;
    supply_id: number
  }[];
}

export type ListRequestsFilters = {
  request_id?: number;
  status?: RequestStatus;

  branch_sender_id?: number;
  branch_receiver_id?: number;

  startDate?: string;
  endDate?: string;

  bodega_central?: boolean | 'true';

  dateField?: 'issue' | 'receipt' | 'delivery';
};

function ensureArray<T>(input: unknown): T[] {
  return Array.isArray(input) ? (input as T[]) : [];
}

function extractList<T>(res: { data: ApiResponse<T[] | T> }): T[] {
  const { success, data, message } = res.data as ApiResponse<any>;
  const list = ensureArray<T>(success ? data : message);
  if (!success) {
    throw new Error(typeof message === 'string' ? message : 'No fue posible listar las solicitudes');
  }
  return list;
}

function extractItem<T>(res: { data: ApiResponse<T> }): T {
  const { success, data, message } = res.data;
  if (!success || !data) {
    throw new Error(
      typeof message === 'string' ? message : 'No fue posible obtener la entrada'
    );
  }
  return data;
}

/** ---------- Helpers de errores amigables ---------- **/

type AnyObj = Record<string, any>;

function getFirstArrayField<T = AnyObj>(obj: AnyObj | undefined | null, fields: string[]): T[] | undefined {
  if (!obj) return undefined;
  for (const f of fields) {
    const v = (obj as AnyObj)[f];
    if (Array.isArray(v) && v.length) return v as T[];
  }
  return undefined;
}

function looksLikeStockInsufficient(apiErr: AnyObj): boolean {
  const code = apiErr?.code || apiErr?.error || apiErr?.type;
  const msg = (apiErr?.message || '').toString().toLowerCase();
  const http = apiErr?.status || apiErr?.statusCode || apiErr?.httpStatus;

  return (
    code === 'STOCK_INSUFFICIENT' ||
    code === 'InsufficientStock' ||
    msg.includes('stock') ||
    msg.includes('inventario') ||
    http === 409 || // Conflict típico
    http === 422    // Unprocessable Entity típico
  );
}

function buildStockInsufficientMessage(apiErr: AnyObj): string {
  // intenta leer detalles en distintas claves comunes
  const details = getFirstArrayField(apiErr, ['details', 'items', 'violations', 'errors']);

  // Construir líneas por ítem si hay detalles
  if (details && details.length) {
    const lines = details.map((d: AnyObj, i: number) => {
      const nombre =
        d.name ||
        d.supply_name ||
        d.item_name ||
        `Ítem #${d.supply_id ?? i + 1}`;

      const req =
        d.requested ??
        d.authorized ??
        d.requested_quantity ??
        d.authorized_quantity ??
        d.quantity;

      const disp =
        d.available ??
        d.stock ??
        d.available_stock ??
        d.on_hand;

      if (req != null && disp != null) {
        return `• ${nombre}: autorizado ${req}, disponible ${disp}`;
      }
      return `• ${nombre}: sin stock suficiente`;
    });

    return `No hay stock suficiente para los siguientes insumos:\n${lines.join('\n')}`;
  }

  // Sin detalles, mensaje genérico pero útil
  return 'No hay stock suficiente para uno o más insumos. Ajusta las cantidades autorizadas o reemplaza los insumos antes de continuar.';
}

function friendlyMessageFromAxiosError(err: any): string {
  // axios suele tener: err.response.status / err.response.data
  const apiErr = err?.response?.data ?? err;

  if (apiErr && looksLikeStockInsufficient(apiErr)) {
    return buildStockInsufficientMessage(apiErr);
  }

  // Si el backend ya envía un mensaje legible, úsalo
  const msg =
    apiErr?.message ||
    apiErr?.error ||
    err?.message;

  return typeof msg === 'string' && msg.trim().length
    ? msg
    : 'No se pudo completar la operación.';
}

/** Wrapper para POST con errores amigables (puedes reutilizar en otros métodos) */
async function postWithFriendlyErrors<T>(url: string, payload: any): Promise<T> {
  try {
    const res = await api.post<ApiResponse<T>>(url, payload);
    return extractItem<T>(res);
  } catch (err: any) {
    const friendly = friendlyMessageFromAxiosError(err);
    const e = new Error(friendly);
    // marca opcional (por si, más arriba, quieres distinguir msgs ya amigables)
    (e as any).__friendly = true;
    throw e;
  }
}

function asTrueFlag(v?: boolean | 'true'): 'true' | undefined {
  if (v === true || v === 'true') return 'true';
  return undefined;
}

/** -------------------------------------------------- **/

export const RequestService = {
  list: async (filters?: ListRequestsFilters): Promise<RequestItem[]> => {
    const params: Record<string, any> = {};

    if (filters?.request_id) params.request_id = filters.request_id;
    if (filters?.status) params.status = filters.status;

    if (filters?.branch_sender_id) params.branch_sender_id = filters.branch_sender_id;
    if (filters?.branch_receiver_id) params.branch_receiver_id = filters.branch_receiver_id;

    if (filters?.startDate) params.startDate = filters.startDate;
    if (filters?.endDate) params.endDate = filters.endDate;

    const central = asTrueFlag(filters?.bodega_central);
    if (central) params.bodega_central = central;

    if (filters?.dateField === 'issue') params.issue_date = 'true';
    else if (filters?.dateField === 'receipt') params.receipt_date = 'true';
    else if (filters?.dateField === 'delivery') params.delivery_date = 'true';

    const res = await api.get<ApiResponse<RequestItem[]>>('/requests', { params });
    return extractList<RequestItem>(res);
  },

  getById: async (request_id: number): Promise<RequestItem | null> => {
    const list = await RequestService.list({ request_id });
    return list[0] ?? null;
  },

  create_manual: async (payload: RequestForm): Promise<RequestItem> => {
    return postWithFriendlyErrors<RequestItem>('/requests', payload);
  },

  send_request: async (payload: SendForm): Promise<RequestItem> => {
    const res = await api.post<ApiResponse<RequestItem>>('/requests/send', payload);
    return extractItem<RequestItem>(res);
  },

  authorize: async (
    request_id: number,
    details: { request_detail_id: number; authorized_quantity: number }[]
  ): Promise<RequestItem> => {
    const res = await api.patch<ApiResponse<RequestItem>>(`/requests/authorize/${request_id}`, { details });
    return extractItem<RequestItem>(res);
  },

  complete: async (
    request_id: number,
    payload?: { delivery_date?: string | null }
  ): Promise<RequestItem> => {
    const res = await api.patch<ApiResponse<RequestItem>>(`/requests/complete/${request_id}`, payload);
    return extractItem<RequestItem>(res);
  },

  ready: async (
    request_id: number,
  ): Promise<RequestItem> => {
    const res = await api.patch<ApiResponse<RequestItem>>(`/requests/ready/${request_id}`);
    return extractItem<RequestItem>(res);
  },

  deactivate: async (
    request_id: number,
  ): Promise<RequestItem> => {
    const res = await api.patch<ApiResponse<RequestItem>>(`/requests/cancel/${request_id}`);
    const { success, data, message } = res.data;
    
    // El backend puede devolver success:true pero sin data, solo con message
    if (success && !data) {
      // Hacer un getById para obtener la solicitud actualizada
      return RequestService.getById(request_id).then(item => {
        if (item) return item;
        throw new Error(typeof message === 'string' ? message : 'No se pudo obtener la solicitud actualizada');
      });
    }
    
    return extractItem<RequestItem>(res);
  },
};
