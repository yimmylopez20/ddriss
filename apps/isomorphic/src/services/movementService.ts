import api from './api';
import { ApiResponse } from '@/types/api';

export type MovementDirection = 'Entrada' | 'Salida';

export type MovementItem = {
  movement_id: number;
  movement_date: string; 
  movement_direction: MovementDirection;
  quantity: number | string;
  unit_price?: number | string | null;
  total_price?: number | string | null;
  status: boolean | 0 | 1;
  supply?: {
    supply_id: number;
    supply_name: string;
    supply_code: string;
    division_id?: number;
  } | null;
  branch?: {
    branch_id: number;
    branch_name: string;
    branch_type_id?: number;
  } | null;
  movement_type?: {
    movement_type_id: number;
    movement_type: string;
  } | null;
  batch?: {
    batch_id: number;
    batch_code: string;
    expiration_date?: string | null;
  } | null;
};

export type ListMovementFilters = {
  active?: boolean;
  movement_id?: number;
  branch_id?: number | number[];
  branch_type_id?: number; // Filtrado frontend
  movement_direction?: MovementDirection;
  movement_type_id?: number;
  supply_id?: number | number[];
  start_date?: string;  
  end_date?: string;    
  division_id?: number;
  requisition_no?: string;
  reference_document?: string;
};

export type CreateMovementPayload = {
  movement_direction: MovementDirection;  
  movement_type_id: number;
  branch_id?: number;
  [k: string]: any;
};

function ensureArray<T>(input: unknown): T[] {
  if (Array.isArray(input)) return input as T[];
  return [];
}

function extractList<T>(res: { data: ApiResponse<T[] | T> }): T[] {
  const { success, data, message } = res.data as ApiResponse<any>;
  const list = ensureArray<T>(success ? data : message);
  if (!success) {
    throw new Error(
      typeof res.data.message === 'string'
        ? res.data.message
        : 'Hubo un error al listar los movimientos'
    );
  }
  return list;
}

function extractItem<T>(res: { data: ApiResponse<T> }): T {
  const { success, data, message } = res.data as ApiResponse<any>;
  if (!success || !data) {
    throw new Error(
      typeof message === 'string' ? message : 'No fue posible obtener el movimiento'
    );
  }
  return data as T;
}

export const MovementService = {
  async list(filters?: ListMovementFilters): Promise<MovementItem[]> {
    const params: Record<string, any> = {};
    if (typeof filters?.active === 'boolean') params.active = filters.active;
    if (filters?.movement_id) params.movement_id = filters.movement_id;

    if (filters?.branch_id !== undefined) params.branch_id = filters.branch_id;
    if (filters?.supply_id !== undefined) params.supply_id = filters.supply_id;

    if (filters?.movement_direction) params.movement_direction = filters.movement_direction;
    if (filters?.movement_type_id) params.movement_type_id = filters.movement_type_id;

    if (filters?.start_date) params.start_date = filters.start_date;
    if (filters?.end_date) params.end_date = filters.end_date;

    if (filters?.division_id) params.division_id = filters.division_id;
  // support request/requisition filters (sent from the filters component)
  if (filters?.requisition_no) params.requisition_no = filters.requisition_no;
  if (filters?.reference_document) params.reference_document = filters.reference_document;

    // DEBUG: log outgoing params to help troubleshoot empty results
    try {
      console.log('[MovementService] list params:', params);
    } catch {}

    const res = await api.get<ApiResponse<MovementItem[]>>('/movements', { params });
    try {
      const succ = Boolean(res?.data?.success);
      const maybeData = res?.data?.data;
      const len = Array.isArray(maybeData) ? maybeData.length : (maybeData ? 1 : 0);
      console.log('[MovementService] response summary:', { success: succ, length: len });
    } catch {}
    return extractList<MovementItem>(res);
  },

  async getById(movement_id: number): Promise<MovementItem | null> {
    const list = await MovementService.list({ movement_id });
    return list[0] ?? null;
  },

  async create(payload: CreateMovementPayload): Promise<MovementItem> {
    const res = await api.post<ApiResponse<MovementItem>>('/movements', payload);
    return extractItem<MovementItem>(res);
  },

  async cancelManualEntry(movement_id: number): Promise<void> {
    const res = await api.patch<ApiResponse<null>>(`/movements/${movement_id}`);
    if (!res.data.success) {
      throw new Error(
        typeof res.data.message === 'string'
          ? res.data.message
          : 'No fue posible cancelar manualmente el movimiento'
      );
    }
  },
};
