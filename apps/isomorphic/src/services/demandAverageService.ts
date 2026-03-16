import api from './api';

export type ApiResponse<T = any> = {
  success: boolean;
  message?: T;
  data?: T;
  errors?: any[];
};

export type DemandAverage = {
  average_id: number;
  average: number | string;
  estado: boolean | 0 | 1;
  supply_id: number;
  branch_id: number;
  month?: string | null;
  createdAt?: string;
  updatedAt?: string;
  supply?: {
    supply_code: string;
    supply_name: string;
    supply_description?: string | null;
  } | null;
  branch?: {
    branch_name: string;
    branch_type_id?: number | null; 
  } | null;
};

export const DemandAverageService = {
  getAll: async (opts?: {
    active?: boolean;
    supply_id?: number | number[];
    branch_id?: number | number[];
    branch_type_id?: number | number[];
  }): Promise<DemandAverage[]> => {
    const params: Record<string, any> = {};
    if (typeof opts?.active === 'boolean') params.active = String(opts.active);
    if (opts?.supply_id !== undefined) params.supply_id = opts.supply_id;
    if (opts?.branch_id !== undefined) params.branch_id = opts.branch_id;

    const res = await api.get<ApiResponse<DemandAverage[]>>('/averages', { params });

    let list: DemandAverage[] =
      Array.isArray(res.data.data)
        ? res.data.data
        : Array.isArray(res.data.message)
        ? (res.data.message as DemandAverage[])
        : [];

    if (!res.data.success) {
      throw new Error((res.data?.message as any) || 'No se pudieron listar los promedios');
    }

    if (opts?.branch_type_id !== undefined) {
      const isArr = Array.isArray(opts.branch_type_id);
      const wanted = isArr ? (opts.branch_type_id as number[]) : [opts.branch_type_id as number];

      list = list.filter((row) => {
        const t = row.branch?.branch_type_id ?? null;
        return t !== null && wanted.some((x) => String(x) === String(t));
      });
    }

    return list;
  },

  create: async (payload: { supply_id: number; branch_id?: number; average: number }) => {
    const res = await api.post<ApiResponse<DemandAverage>>('/averages', payload);
    if (!res.data.success) {
      throw new Error((res.data?.message as any) || 'No se pudo crear el promedio');
    }
    return (res.data.data || res.data.message) as DemandAverage;
  },

  replace: async (payload: { supply_id: number; branch_id?: number; average: number }) => {
    const res = await api.post<ApiResponse<DemandAverage>>('/averages/replace', payload);
    if (!res.data.success) {
      throw new Error((res.data?.message as any) || 'No se pudo reemplazar el promedio');
    }
    return (res.data.data || res.data.message) as DemandAverage;
  },

  deactivate: async (average_id: number) => {
    const res = await api.delete<ApiResponse>('/averages/' + average_id);
    if (!res.data.success) {
      throw new Error((res.data?.message as any) || 'No se pudo desactivar el promedio');
    }
    return true;
  },

  automatic: async (opts?: { branch_id?: number }): Promise<{ supply_id: number; supply_code: string; supply_name: string; average: number }[]> => {
    const params: Record<string, any> = {};
    if (opts?.branch_id !== undefined) params.branch_id = opts.branch_id;

    const res = await api.get<ApiResponse<any[]>>('/averages/automatic', { params });

    const list = Array.isArray(res.data.data)
      ? res.data.data
      : Array.isArray(res.data.message)
      ? (res.data.message as any[])
      : [];

    if (!res.data.success) {
      throw new Error((res.data?.message as any) || 'No se pudieron calcular los promedios automáticos');
    }

    return list.map((it: any) => ({
      supply_id: Number(it.supply_id),
      supply_code: String(it.supply_code),
      supply_name: String(it.supply_name),
      average: Number(it.average),
    }));
  },

  createAutomatic: async (payload: { branch_id?: number; data: { supply_id: number; average: number }[] }) => {
    const res = await api.post<ApiResponse>('/averages/automatic', payload);
    if (!res.data.success) {
      throw new Error((res.data?.message as any) || 'No se pudieron crear los promedios automáticos');
    }
    return true;
  },

  /** 🔹 NUEVA: registra/actualiza promedios automáticos (upsert por supply_id + branch_id) */
  createAutomaticAverage: async (payload: { branch_id?: number; data: { supply_id: number; average: number }[] }) => {
    const res = await api.post<ApiResponse>('/averages/automatic', payload);
    if (!res.data.success) {
      throw new Error((res.data?.message as any) || 'Error al registrar promedios automáticos');
    }
    return true;
  },
};
