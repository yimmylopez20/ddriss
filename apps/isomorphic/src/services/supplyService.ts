import { ApiResponse } from '@/types/api';
import api from './api';

export type Supply = {
  supply_id: number;
  supply_code: string;
  supply_name: string;
  unit_price?: string | number;
  supply_description?: string | null;
  status: boolean | 0 | 1;
  division_id: number;
  createdAt?: string;
  updatedAt?: string;
  division?: { division_name: string } | null;
};

const humanizeUniqueError = (msg?: string) => {
  if (!msg) return undefined;
  if (/(duplicate|duplicado|unique|constraint|clave.*única|llave.*única)/i.test(msg)) {
    return 'Ese código ya existe. Elige otro.';
  }
  if (/409/.test(msg)) {
    return 'Ese código ya existe. Elige otro.';
  }
  return undefined;
};

export const SupplyService = {
  getAll: async (opts?: { activos?: boolean; supply_id?: number }): Promise<Supply[]> => {
    const params: Record<string, any> = {};
    if (opts?.activos) params.activos = true;
    if (opts?.supply_id) params.supply_id = opts.supply_id;

    const res = await api.get<ApiResponse<Supply[]>>('/supplies', { params });

    const list =
      Array.isArray(res.data.data)
        ? res.data.data
        : Array.isArray(res.data.message)
        ? (res.data.message as Supply[])
        : [];
        
    if (!res.data.success) {
      throw new Error(
        typeof res.data.message === 'string' ? res.data.message : 'Error cargando insumos'
      );
    }
    return list;
  },

  search: async (q: string, opts?: { activos?: boolean; limit?: number }): Promise<Supply[]> => {
    const query = q.trim();
    const limit = opts?.limit ?? 20;

    try {
      const params: Record<string, any> = { q: query };
      if (opts?.activos) params.activos = true;

      const res = await api.get<ApiResponse<Supply[]>>('/supplies', { params });

      let list: Supply[] =
        Array.isArray(res.data.data)
          ? res.data.data
          : Array.isArray(res.data.message)
          ? (res.data.message as Supply[])
          : [];

      if (limit && list.length > limit) list = list.slice(0, limit);
      if (!res.data.success) throw new Error('fallback');

      return list;
    } catch {
      const all = await SupplyService.getAll({ activos: opts?.activos });
      if (!query) return all.slice(0, limit);

      const qLow = query.toLowerCase();
      const scored = all
        .map((s) => {
          const code = s.supply_code?.toLowerCase() ?? '';
          const name = s.supply_name?.toLowerCase() ?? '';
          let score = 3;
          if (code.startsWith(qLow)) score = 0;
          else if (name.startsWith(qLow)) score = 1;
          else if (code.includes(qLow) || name.includes(qLow)) score = 2;
          else score = 99;
          return { s, score };
        })
        .filter((x) => x.score < 99)
        .sort((a, b) => a.score - b.score)
        .slice(0, limit)
        .map((x) => x.s);
      return scored;
    }
  },

  getById: async (id: number): Promise<Supply> => {
    const res = await api.get<ApiResponse<Supply[]>>('/supplies', {
      params: { supply_id: id },
    });
    const list = Array.isArray(res.data.data)
      ? res.data.data
      : Array.isArray(res.data.message)
      ? (res.data.message as Supply[])
      : [];
    const supply = list[0];
    if (!res.data.success || !supply) throw new Error('Insumo no encontrado');
    return supply;
  },

  create: async (data: Partial<Supply>): Promise<Supply> => {
    try {
      const res = await api.post<ApiResponse<Supply>>('/supplies', data);
      const supply = res.data.data ?? (res.data.message as unknown as Supply);
      if (!res.data.success || !supply) throw new Error('Error creando insumo');
      return supply;
    } catch (err: any) {
      const body = err?.response?.data as Partial<ApiResponse<any>> | undefined;
      const rawDetail =
        (Array.isArray(body?.errors) && typeof (body!.errors![0] as any)?.message === 'string'
          ? ((body!.errors![0] as any).message as string)
          : undefined) ||
        (Array.isArray(body?.data) && typeof (body!.data![0] as any)?.message === 'string'
          ? ((body!.data![0] as any).message as string)
          : undefined) ||
        (typeof body?.message === 'string' ? body.message : undefined) ||
        (typeof body?.data === 'string' ? (body.data as string) : undefined) ||
        (err?.response?.status ? `HTTP ${err.response.status}` : err?.message) ||
        'Error creando insumo';

      const friendly = humanizeUniqueError(rawDetail);
      throw new Error(friendly ?? rawDetail);
    }
  },

  update: async (id: number, data: Partial<Supply>): Promise<Supply> => {
    try {
      const res = await api.put<ApiResponse<Supply>>(`/supplies/${id}`, data);
      const supply = res.data.data ?? (res.data.message as unknown as Supply);
      if (!res.data.success || !supply) {
        throw new Error('Error actualizando insumo');
      }
      return supply;
    } catch (err: any) {
      const body = err?.response?.data as Partial<ApiResponse<any>> | undefined;
      const rawDetail =
        (Array.isArray(body?.errors) && typeof (body!.errors![0] as any)?.message === 'string'
          ? ((body!.errors![0] as any).message as string)
          : undefined) ||
        (Array.isArray(body?.data) && typeof (body!.data![0] as any)?.message === 'string'
          ? ((body!.data![0] as any).message as string)
          : undefined) ||
        (typeof body?.message === 'string' ? body.message : undefined) ||
        (typeof body?.data === 'string' ? (body.data as string) : undefined) ||
        (err?.response?.status ? `HTTP ${err.response.status}` : err?.message) ||
        'Error actualizando insumo';

      const friendly = humanizeUniqueError(rawDetail);
      throw new Error(friendly ?? rawDetail);
    }
  },

  deactivate: async (id: number): Promise<void> => {
    const res = await api.delete<ApiResponse<string>>(`/supplies/${id}`);
    if (!res.data.success) {
      const msg =
        (typeof res.data.message === 'string' && res.data.message) ||
        'No se pudo desactivar el insumo';
      throw new Error(msg);
    }
  },

  activate: async (id: number): Promise<void> => {
    const res = await api.patch<ApiResponse<string>>(`/supplies/${id}`);
    if (!res.data?.success) {
      const msg =
        (typeof res.data?.message === 'string' && res.data.message) ||
        'No se pudo activar el insumo';
      throw new Error(msg);
    }
  },
};
