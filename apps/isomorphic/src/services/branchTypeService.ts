import api from './api';

export type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
  errors?: unknown;
};

export type BranchType = {
  branch_type_id: number;
  branch_type: string;
  status?: boolean | 0 | 1;
};

type ListOpts = {
  active?: boolean;             
  branch_type_id?: number;
};

const BASE = '/branchTypes';

export const BranchTypeService = {
  async getAll(opts?: ListOpts): Promise<BranchType[]> {
    const params: Record<string, any> = {
      ...(opts?.active !== undefined ? { active: opts.active } : {}),   
      ...(opts?.branch_type_id !== undefined ? { branch_type_id: opts.branch_type_id } : {}),
    };
    const res = await api.get<ApiResponse<BranchType[]>>(BASE, { params });
    if (!res.data.success) throw new Error(res.data.message || 'Error cargando tipos de sede');
    return res.data.data ?? [];
  },

  async getAllActive(): Promise<BranchType[]> {
    return this.getAll({ active: true });  
  },

  async getById(id: number): Promise<BranchType | null> {
    const list = await this.getAll({ branch_type_id: id });
    return Array.isArray(list) && list.length ? list[0] : null;
  },
};
