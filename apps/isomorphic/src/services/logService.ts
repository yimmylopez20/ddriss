import api from './api';
import { ApiResponse } from '@/types/api';

export type LogUser = {
  username: string;
  names?: string;
  last_names?: string;
  branch?: {
    branch_name: string;
  } | null;
};

export type LogItem = {
  log_id: number;
  log_datetime: string;
  action?: string;
  detail?: string;
  user?: LogUser | null;
};

type ListOpts = {
  username?: string;
  branch_name?: string;
};

function isLogArray(x: any): x is LogItem[] {
  return Array.isArray(x);
}

function unwrapList(res: { data: ApiResponse<unknown> }): LogItem[] {
  const d = res.data;
  if (isLogArray((d as any).data)) return (d as any).data;
  if (isLogArray((d as any).message)) return (d as any).message;
  return [];
}

export const LogService = {
  getAll: async (): Promise<LogItem[]> => {
    const res = await api.get<ApiResponse<unknown>>('/logs');
    if (!(res.data as any).success) throw new Error((res.data as any).message || 'Error cargando logs');
    return unwrapList(res);
  },
  getAllFiltered: async (opts?: ListOpts): Promise<LogItem[]> => {
    const params: Record<string, any> = {};
    if (opts?.username) params.username = opts.username;
    if (opts?.branch_name) params.branch_name = opts.branch_name;

    const res = await api.get<ApiResponse<unknown>>('/logs', { params });
    if (!(res.data as any).success) throw new Error((res.data as any).message || 'Error cargando logs');
    return unwrapList(res);
  },
};
