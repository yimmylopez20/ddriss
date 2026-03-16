import api from './api';
import { ApiResponse } from '@/types/api';

export type EntryDetail = {
  entry_detail_id?: number;
  unit_quantity: number;
  entry_price: number;
  expiration_date?: string | null;
  supply_id: number;
  batch_code: string;
  supply?: {
    supply_id: number;
    supply_name: string;
    division?: {
      division_id: number;
      division_name: string;
    } | null;
  } | null;
};

export type Entry = {
  entry_id: number;
  entry_date: string;
  total: number | string;
  reference_document: string;
  branch_id: number;
  status: boolean | 0 | 1;
  createdAt?: string;
  updatedAt?: string;
  branch?: {
    branch_id: number;
    branch_name: string;
    branch_type_id?: number | null;
  } | null;
  entry_details?: EntryDetail[];
};

export type CreateEntryPayload = {
  entry_date: string;
  reference_document: string;
  branch_id?: number;
  details: Array<{
    unit_quantity: number;
    entry_price: number;
    expiration_date?: string;
    supply_id: number;
    batch_code: string;
  }>;
};

export type ListEntriesFilters = {
  active?: boolean;
  entry_id?: number;
  supply_id?: number | number[];
  branch_id?: number | number[];
  branch_type_id?: number | number[];  
  start_date?: string;
  end_date?: string;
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
        : 'Hubo un error al listar las entradas'
    );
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

export const EntryService = {
  list: async (filters?: ListEntriesFilters): Promise<Entry[]> => {
    const params: Record<string, any> = {};

    if (typeof filters?.active === 'boolean') params.active = filters.active;
    if (filters?.entry_id) params.entry_id = filters.entry_id;

    if (filters?.supply_id !== undefined) params.supply_id = filters.supply_id;
    if (filters?.branch_id !== undefined) params.branch_id = filters.branch_id;

    if (filters?.branch_type_id !== undefined) {
      params.branch_type_id = filters.branch_type_id;
    }

    if (filters?.start_date) params.start_date = filters.start_date;
    if (filters?.end_date) params.end_date = filters.end_date;

    const res = await api.get<ApiResponse<Entry[]>>('/entries', { params });
    return extractList<Entry>(res);
  },

  getById: async (entry_id: number): Promise<Entry | null> => {
    const list = await EntryService.list({ entry_id });
    return list[0] ?? null;
  },

  create: async (payload: CreateEntryPayload): Promise<Entry> => {
    const res = await api.post<ApiResponse<Entry>>('/entries', payload);
    return extractItem<Entry>(res);
  },

  cancel: async (entry_id: number): Promise<void> => {
    const res = await api.delete<ApiResponse<null>>(`/entries/${entry_id}`);
    if (!res.data.success) {
      throw new Error(
        typeof res.data.message === 'string'
          ? res.data.message
          : 'No fue posible anular la entrada'
      );
    }
  },
};
