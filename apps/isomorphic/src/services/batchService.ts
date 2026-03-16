import api from './api';

export type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
  errors?: unknown;
};

export type BatchStatusLight = 'rojo' | 'amarillo' | 'verde';

export type Batch = {
  batch_id: number;
  batch_code: string;
  expiration_date?: string | null;
  status?: boolean | 0 | 1;
  initial_quantity?: number | null;
  remaining_quantity?: number | null;
  statusLight?: BatchStatusLight;
  entry?: {
    entry_id: number;
    entry_date?: string | null;
    branch_id?: number;
    reference_document?: string | null;
  } | null;
  stock?: {
    stock_id: number;
    unit_quantity?: number | null;
    supply_id: number;
    supply?: {
      supply_id: number;
      supply_name: string;
      supply_code: string;
      division?: {
        division_id: number;
        division_name: string;
      } | null;
    } | null;
  } | null;
};

export type BatchListOpts = {
  active?: boolean | 'true' | 'false';
  batch_id?: number;
  batch_code?: string;
  supply_id?: number | number[];
  branch_id?: number;
  start_date?: string;
  end_date?: string;
  expiration_start_date?: string;
  expiration_end_date?: string;
  entry_id?: number;
};

const BASE = '/batches';

export const BatchService = {
  async getAll(): Promise<Batch[]> {
    const res = await api.get<ApiResponse<Batch[]>>(BASE);
    if (!res.data.success) throw new Error(res.data.message || 'Error cargando lotes');
    return res.data.data ?? [];
  },

  async getAllFiltered(opts?: BatchListOpts): Promise<Batch[]> {
    const params: Record<string, any> = {};
    if (opts?.active !== undefined) params.active = opts.active;
    if (opts?.batch_id !== undefined) params.batch_id = opts.batch_id;
    if (opts?.batch_code) params.batch_code = opts.batch_code; 
    if (opts?.supply_id !== undefined) params.supply_id = opts.supply_id;
    if (opts?.branch_id !== undefined) params.branch_id = opts.branch_id;
    if (opts?.start_date) params.start_date = opts.start_date;
    if (opts?.end_date) params.end_date = opts.end_date;
    if (opts?.expiration_start_date) params.expiration_start_date = `${opts.expiration_start_date} 00:00:00`;
    if (opts?.expiration_end_date) params.expiration_end_date = `${opts.expiration_end_date} 23:59:59.999`;
    if (opts?.entry_id !== undefined) params.entry_id = opts.entry_id;

    const res = await api.get<ApiResponse<Batch[]>>(BASE, { params });
    if (!res.data.success) throw new Error(res.data.message || 'Error cargando lotes');
    return res.data.data ?? [];
  },

  async getByCode(batch_code: string): Promise<Batch | undefined> {
    const list = await BatchService.getAllFiltered({ batch_code });
    return Array.isArray(list) ? list[0] : undefined;
  },

  async search(
    q: string,
    opts?: {
      active?: boolean | 'true' | 'false';
      branch_id?: number;
      supply_id?: number;
      limit?: number;
    }
  ): Promise<Batch[]> {
    const query = (q ?? '').trim().toLowerCase();
    const limit = opts?.limit ?? 25;

    const base = await BatchService.getAllFiltered({
      active: opts?.active,
      branch_id: opts?.branch_id,
      supply_id: opts?.supply_id,
    });

    if (!query) return base.slice(0, limit);

    const scored = base
      .map((b) => {
        const code = (b.batch_code ?? '').toLowerCase();
        const sname = (b.stock?.supply?.supply_name ?? '').toLowerCase();
        const scode = (b.stock?.supply?.supply_code ?? '').toLowerCase();

        let score = 99;
        if (code.startsWith(query)) score = 0;
        else if (scode.startsWith(query)) score = 1;
        else if (sname.startsWith(query)) score = 2;
        else if (code.includes(query) || scode.includes(query) || sname.includes(query)) score = 3;

        return { b, score };
      })
      .filter((x) => x.score < 99)
      .sort((a, b) => a.score - b.score)
      .slice(0, limit)
      .map((x) => x.b);

    return scored;
  },
};
