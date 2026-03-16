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
  status?: number | boolean;
};

export type Municipality = {
  municipality_id: number;
  municipality: string;
  status?: number | boolean;
};

export const CatalogService = {
  async getBranchTypes(): Promise<BranchType[]> {
    const res = await api.get<ApiResponse<BranchType[]>>('/branchTypes');
    if (!res.data.success) throw new Error(res.data.message || 'Error cargando tipos de sede');
    return res.data.data ?? [];
  },

  async getMunicipalities(): Promise<Municipality[]> {
    const res = await api.get<ApiResponse<Municipality[]>>('/branches/municipalities');
    if (!res.data.success) throw new Error(res.data.message || 'Error cargando municipios');
    return res.data.data ?? [];
  },
};
