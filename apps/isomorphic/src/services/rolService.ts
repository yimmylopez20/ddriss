import { ApiResponse } from '@/types/api';
import api from './api';

export type Rol = {
  role_id: number;
  role_name: string;
};

export const RolService = {
getAll: async (): Promise<Rol[]> => {
    const res = await api.get<ApiResponse<Rol[]>>('/roles', { params: { activos: 'true' } });
    const roles = Array.isArray(res.data.data)
      ? res.data.data
      : Array.isArray(res.data.message)
      ? (res.data.message as Rol[])
      : [];

    if (!res.data.success || roles.length === 0) {
      throw new Error('Error cargando roles');
    }

    return roles;
  },

  getById: async (id: number): Promise<Rol> => {
    const res = await api.get<ApiResponse<Rol[] | Rol>>('/roles', { params: { role_id: id } });
    const candidate =
      (res.data.data as any) ?? (res.data.message as any) ?? null;
    const rol = Array.isArray(candidate) ? candidate[0] : candidate;

    if (!res.data.success || !rol) {
      throw new Error('Rol no encontrado');
    }

    return rol as Rol;
  },
};
