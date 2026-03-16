import api from './api';

export type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
  errors?: unknown;
};

export type Branch = {
  branch_id: number;
  branch_name: string;
  representative_name?: string;
  representative_phone?: string;
  municipality_id?: number;
  branch_type_id?: number;
  status?: boolean | 0 | 1;

  municipality?: { municipality: string } | null;
  branch_type?: { branch_type: string } | null;
};

type ListOpts = {
  activos?: boolean;
  branch_id?: number;
  branch_type_id?: number | number[];
  municipality_id?: number | number[];
};

type WriteBranch = {
  branch_name: string;
  representative_name: string;
  representative_phone: string;
  municipality_id: number;
  branch_type_id: number;
};

const BASE = '/branches';

function serializeNoBrackets(params: Record<string, any> = {}) {
  const usp = new URLSearchParams();
  for (const [key, raw] of Object.entries(params)) {
    if (raw === undefined || raw === null || raw === '') continue;
    if (Array.isArray(raw)) {
      for (const v of raw) usp.append(key, String(v));
    } else {
      usp.append(key, String(raw));
    }
  }
  return usp.toString();
}

const DISTRICT_TYPES = [1, 2]; 
const SERVICE_TYPE = [3,4,5,6];        
const RECEIVER_TYPES = [2, 3, 4, 5, 6];

export const BranchService = {
  async getAll(): Promise<Branch[]> {
    const res = await api.get<ApiResponse<Branch[]>>(BASE);
    if (!res.data.success) throw new Error(res.data.message || 'Error cargando sedes');
    return res.data.data ?? [];
  },

  async getAllFiltered(opts?: ListOpts): Promise<Branch[]> {
    const res = await api.get<ApiResponse<Branch[]>>(BASE, {
      params: opts ?? {},
      paramsSerializer: { serialize: serializeNoBrackets },
    });
    if (!res.data.success) throw new Error(res.data.message || 'Error cargando sedes');
    return res.data.data ?? [];
  },
  async searchReceivers(
    q: string,
    opts?: { limit?: number; municipality_id?: number | number[]; activos?: boolean }
  ) {
    return BranchService.search(q, {
      limit: opts?.limit ?? 20,
      activos: opts?.activos ?? true,
      branch_type_id: RECEIVER_TYPES,
      municipality_id: opts?.municipality_id,
    });
  },
  async search(
    q: string,
    opts?: {
      activos?: boolean;
      limit?: number;
      branch_type_id?: number | number[];
      municipality_id?: number | number[];
    }
  ): Promise<Branch[]> {
    const query = q.trim();
    const limit = opts?.limit ?? 20;

    try {
      const params: Record<string, any> = {};
      if (query) params.q = query; 
      if (opts?.activos) params.activos = true;
      if (opts?.branch_type_id !== undefined) params.branch_type_id = opts.branch_type_id;
      if (opts?.municipality_id !== undefined) params.municipality_id = opts.municipality_id;

      const res = await api.get<ApiResponse<Branch[]>>(BASE, {
        params,
        paramsSerializer: { serialize: serializeNoBrackets },
      });

      let list: Branch[] = Array.isArray(res.data.data) ? res.data.data : [];
      if (!res.data.success) throw new Error('fallback');
      if (limit && list.length > limit) list = list.slice(0, limit);
      return list;
    } catch {
      const all = await BranchService.getAllFiltered({
        activos: opts?.activos,
        branch_type_id: opts?.branch_type_id,
        municipality_id: opts?.municipality_id,
      });
      if (!query) return all.slice(0, limit);
      const qLow = query.toLowerCase();
      const scored = all
        .map((b) => {
          const name = b.branch_name?.toLowerCase() ?? '';
          let score = 99;
          if (name.startsWith(qLow)) score = 0;
          else if (name.includes(qLow)) score = 1;
          return { b, score };
        })
        .filter((x) => x.score < 99)
        .sort((a, b) => a.score - b.score)
        .slice(0, limit)
        .map((x) => x.b);
      return scored;
    }
  },

  async searchDistricts(
    q: string,
    opts?: {
      limit?: number;
      municipality_id?: number | number[];
      activos?: boolean;
    }
  ): Promise<Branch[]> {
    return BranchService.search(q, {
      limit: opts?.limit ?? 20,
      activos: opts?.activos ?? true,
      branch_type_id: DISTRICT_TYPES,
      municipality_id: opts?.municipality_id,
    });
  },

  async searchServices(
    q: string,
    opts?: {
      limit?: number;
      municipality_id?: number | number[];
      activos?: boolean;
    }
  ): Promise<Branch[]> {
    return BranchService.search(q, {
      limit: opts?.limit ?? 20,
      activos: opts?.activos ?? true,
      branch_type_id: SERVICE_TYPE,
      municipality_id: opts?.municipality_id,
    });
  },

  async getById(id: number): Promise<Branch> {
    const res = await api.get<ApiResponse<Branch[]>>(BASE, {
      params: { branch_id: id },
      paramsSerializer: { serialize: serializeNoBrackets },
    });
    if (!res.data.success) throw new Error(res.data.message || 'Sede no encontrada');
    const item = Array.isArray(res.data.data) ? res.data.data[0] : undefined;
    if (!item) throw new Error('Sede no encontrada');
    return item;
  },

  create: async (
    payload: Omit<Branch, 'branch_id' | 'status' | 'municipality' | 'branch_type'>
  ): Promise<Branch> => {
    const isDistrict = Number(payload.branch_type_id) === 2;
    const body = isDistrict
      ? {
          branch_name: payload.branch_name,
          representative_name: payload.representative_name,
          representative_phone: payload.representative_phone,
          municipality_id: payload.municipality_id,
        }
      : payload;

    const url = isDistrict ? `${BASE}/district` : BASE;
    const res = await api.post<ApiResponse<unknown>>(url, body);
    if (!res.data.success) throw new Error(res.data.message || 'No se pudo crear la sede');

    const d = res.data as ApiResponse<any>;
    return (d.data as any) ?? (d.message as any);
  },

  update: async (branch_id: number, payload: Partial<Branch>): Promise<Branch> => {
    const isDistrict = Number(payload.branch_type_id ?? 0) === 2;
    const body = isDistrict
      ? {
          branch_name: payload.branch_name,
          representative_name: payload.representative_name,
          representative_phone: payload.representative_phone,
          municipality_id: payload.municipality_id,
        }
      : payload;

    const url = isDistrict ? `${BASE}/district/${branch_id}` : `${BASE}/${branch_id}`;
    const res = await api.put<ApiResponse<unknown>>(url, body);
    if (!res.data.success) throw new Error(res.data.message || 'No se pudo actualizar la sede');

    const d = res.data as ApiResponse<any>;
    return (d.data as any) ?? (d.message as any);
  },

  async deactivate(branch_id: number, isDistrict = false): Promise<void> {
    const url = isDistrict ? `${BASE}/district/${branch_id}` : `${BASE}/${branch_id}`;
    const res = await api.delete<ApiResponse<null>>(url);
    if (!res.data.success) throw new Error(res.data.message || 'No se pudo desactivar la sede');
  },

  async activate(branch_id: number, isDistrict = false): Promise<void> {
    const url = isDistrict ? `${BASE}/district/${branch_id}` : `${BASE}/${branch_id}`;
    const res = await api.patch<ApiResponse<null>>(url);
    if (!res.data.success) throw new Error(res.data.message || 'No se pudo activar la sede');
  },
};
