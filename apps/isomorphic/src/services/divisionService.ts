import { ApiResponse } from '@/types/api';
import api from './api';

export type Division = {
  division_id: number;
  division_name: string;
  division_description?: string | null;
  status?: boolean | 0 | 1;
  createdAt?: string;
  updatedAt?: string;
};

function extractError(err: any, fallback: string) {
  const body = err?.response?.data as Partial<ApiResponse<any>> | undefined;
  const detail =
    (Array.isArray(body?.errors) && typeof (body!.errors![0] as any)?.message === 'string'
      ? ((body!.errors![0] as any).message as string)
      : undefined) ||
    (Array.isArray(body?.data) && typeof (body!.data![0] as any)?.message === 'string'
      ? ((body!.data![0] as any).message as string)
      : undefined) ||
    (typeof body?.message === 'string' ? body.message : undefined) ||
    (typeof body?.data === 'string' ? (body.data as string) : undefined) ||
    (err?.response?.status ? `HTTP ${err.response.status}` : err?.message) ||
    fallback;
  return detail;
}

export const DivisionService = {
  async getAll(): Promise<Division[]> {
    const res = await api.get<ApiResponse<Division[]>>('/divisions');
    const list = Array.isArray(res.data.data)
      ? res.data.data
      : Array.isArray(res.data.message)
      ? (res.data.message as Division[])
      : [];
    if (!res.data.success) throw new Error('Error cargando divisiones');
    return list;
  },

  async getById(id: number): Promise<Division> {
    const res = await api.get<ApiResponse<Division[]>>('/divisions', {
      params: { division_id: id },
    });
    const list = Array.isArray(res.data.data)
      ? res.data.data
      : Array.isArray(res.data.message)
      ? (res.data.message as Division[])
      : [];
    const division = list[0];
    if (!res.data.success || !division) throw new Error('División no encontrada');
    return division;
  },

  async create(data: Partial<Division>): Promise<Division> {
    try {
      const res = await api.post<ApiResponse<Division>>('/divisions', data);
      const division = res.data.data ?? (res.data.message as unknown as Division);
      if (!res.data.success || !division) throw new Error('Error creando división');
      return division;
    } catch (err: any) {
      throw new Error(extractError(err, 'Error creando división'));
    }
  },

  async update(id: number, data: Partial<Division>): Promise<Division> {
    try {
      const res = await api.put<ApiResponse<Division>>(`/divisions/${id}`, data);
      const division = res.data.data ?? (res.data.message as unknown as Division);
      if (!res.data.success || !division) throw new Error('Error actualizando división');
      return division;
    } catch (err: any) {
      throw new Error(extractError(err, 'Error actualizando división'));
    }
  },

  async deactivate(id: number): Promise<void> {
    const res = await api.delete<ApiResponse<string>>(`/divisions/${id}`);
    if (!res.data.success) {
      const msg =
        (typeof res.data.message === 'string' && res.data.message) ||
        'No se pudo desactivar la división';
      throw new Error(msg);
    }
  },
  async activate(id: number): Promise<void> {
    try {
      const res = await api.patch<ApiResponse<null>>(`/divisions/${id}`);
      if (!res.data.success) {
        const msg =
          (typeof res.data.message === 'string' && res.data.message) ||
          'No se pudo activar la división';
        throw new Error(msg);
      }
    } catch (err: any) {
      throw new Error(extractError(err, 'Error activando división'));
    }
  },
};
