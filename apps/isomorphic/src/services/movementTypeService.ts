// src/services/movementTypeService.ts
import api from './api';
import { ApiResponse } from '@/types/api';

export type MovementType = {
  movement_type_id: number;
  movement_type: string;
};

export type ListMovementTypeFilters = {
  movement_type_id?: number;  
};

function isMovementTypeArray(x: any): x is MovementType[] {
  return Array.isArray(x);
}
function unwrapList(res: { data: ApiResponse<unknown> }): MovementType[] {
  const d = res.data as any;
  if (isMovementTypeArray(d?.data)) return d.data;
  if (isMovementTypeArray(d?.message)) return d.message;
  return [];
}

export const MovementTypeService = {
  list: async (filters?: ListMovementTypeFilters): Promise<MovementType[]> => {
    const params: Record<string, any> = {};
    if (filters?.movement_type_id) params.movement_type_id = filters.movement_type_id;

    const res = await api.get<ApiResponse<unknown>>('/movementTypes', { params });
    if (!(res.data as any).success) {
      throw new Error((res.data as any).message || 'Error listando tipos de movimiento');
    }
    return unwrapList(res);
  },

  getById: async (movement_type_id: number): Promise<MovementType | null> => {
    const list = await MovementTypeService.list({ movement_type_id });
    return list[0] ?? null;
  },
};
