import api from './api';
import { ApiResponse } from '@/types/api';

export type AverageRow = {
  supply_id: number | null;
  supply_code?: string | null;
  supply_name?: string | null;

  branch_id?: number | null;
  branch_name?: string | null;

  stock_quantity?: number | null;         
  average_demand?: number | string | null; 
  meses_restantes?: number | string | null; 
  nivel_abastecimiento?: string | null;     

  existence?: number | null;
  avg_demand?: number | null;
  level?: string | null;
  level_code?: string | null;

  estado?: 0 | 1 | boolean;
};


export type AverageListOpts = {
  active?: boolean | 'true' | 'false';
  supply_id?: number | number[];
  branch_id?: number | number[];
};

function toNum(x: any): number | null {
  if (x === null || x === undefined) return null;
  if (typeof x === 'string') {
    const trimmed = x.trim();
    if (!trimmed) return null;
    const n = Number(trimmed);
    return Number.isFinite(n) ? n : null;
  }
  return Number.isFinite(x) ? Number(x) : null;
}

function toLevelCode(raw?: string | null): string | null {
  if (!raw) return null;
  const k = raw.toString().trim().toUpperCase();
  if (k.startsWith('CRIT'))  return 'CRITICO';
  if (k.startsWith('NORM'))  return 'NORMAL';
  if (k.startsWith('SOBRE')) return 'SOBRE';
  return k;
}

function normalizeRow(r: any): AverageRow {
  const rawSupply = r?.stock?.supply ?? r?.supply ?? {};
  const rawBranch = r?.branch ?? r?.entry?.branch ?? {};

  const supplyId = toNum(r?.supply_id ?? rawSupply?.supply_id);
  const branchId = toNum(r?.branch_id ?? r?.entry?.branch_id ?? rawBranch?.branch_id);

  return {
    supply_id: supplyId ?? null,
    supply_code: r?.supply_code ?? rawSupply?.supply_code ?? null,
    supply_name: r?.supply_name ?? rawSupply?.supply_name ?? null,
    branch_id: branchId ?? null,
    branch_name: r?.branch_name ?? rawBranch?.branch_name ?? null,
    existence: toNum(r.stock_quantity),
    avg_demand: toNum(r.average_demand),
    meses_restantes: toNum(r.meses_restantes),

    level: r.nivel_abastecimiento ?? null,
    level_code: toLevelCode(r.nivel_abastecimiento),

    estado: (r.estado as any) ?? undefined,
  };
}

function unwrapList(res: { data: ApiResponse<unknown> }): AverageRow[] {
  const d = res.data as any;
  const payload = d?.data ?? d?.message;

  let arr: any[] = [];
  if (Array.isArray(payload)) {
    arr = payload;
  } else if (payload && typeof payload === 'object') {
    arr = Object.values(payload);
  }
  return arr.map(normalizeRow);
}

const REPORT_PATH = '/stockReports';

export const StockAverageService = {
  getReport: async (): Promise<AverageRow[]> => {
    const res = await api.get<ApiResponse<unknown>>(REPORT_PATH);
    if (!(res.data as any).success) {
      throw new Error(((res.data as any).message as any) || 'Error cargando reporte');
    }
    return unwrapList(res);
  },

  getReportFiltered: async (opts?: AverageListOpts): Promise<AverageRow[]> => {
    const params: Record<string, any> = {};
    if (opts?.active !== undefined) params.active = opts.active;
    if (opts?.supply_id !== undefined) params.supply_id = opts.supply_id;
    if (opts?.branch_id !== undefined) params.branch_id = opts.branch_id;

    const res = await api.get<ApiResponse<unknown>>(REPORT_PATH, { params });
    if (!(res.data as any).success) {
      throw new Error(((res.data as any).message as any) || 'Error cargando reporte');
    }
    return unwrapList(res);
  },
};
