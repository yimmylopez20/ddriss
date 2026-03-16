import api from './api';
import { ApiResponse } from '@/types/api';

interface LoginInnerData {
  accessToken?: string;
  user?: { user_id: number; names: string; last_names: string; role: string };
  mustChangePassword?: boolean;
  tempToken?: string;
}

export const login = async (username: string, password: string): Promise<LoginInnerData> => {
  const response = await api.post<ApiResponse<LoginInnerData>>('/auth/login', { username, password });
  // Normalize error handling: when backend returns success: false we throw an Error
  // that includes the original response payload so callers (and UI helpers) can
  // inspect response.data.message, status, etc. This avoids ambiguous thrown
  // values and makes error handling consistent across cases (user not found,
  // invalid password, etc.).
  if (!response.data.success) {
    const err: any = new Error(response.data.message || 'Login failed');
    err.response = { data: response.data, status: response.status };
    throw err;
  }

  // Ensure we always return an object for callers (not an array/undefined)
  return (response.data.data as LoginInnerData) ?? {};
};

export const refresh = async (): Promise<{ accessToken: string }> => {
  try {
    const response = await api.post<ApiResponse<{ accessToken: string }>>(
      '/auth/refresh',
      null, 
      { withCredentials: true } 
    );

    if (!response.data.success) {
      throw new Error(response.data.message || 'Refresh failed');
    }

    return response.data.data;
  } catch (err) {
    console.error('Error refreshing token', err);
    throw err;
  }
};

export const logout = async (): Promise<void> => {
  const response = await api.post<ApiResponse<void>>('/auth/logout', {}, {
  withCredentials: true,
});
  if (!response.data.success) {
    throw new Error(response.data.message || 'Logout failed');
  }
};

/**
 * Change a temporary password using the cookie-based temp token.
 * The backend middleware `authenticateTempChange` expects the token in a cookie
 * named `tempToken` and validates it server-side. We call the endpoint with
 * credentials so cookies are sent.
 */
export const changeOwnPassword = async (newPassword: string): Promise<void> => {
  try {
    // Try primary endpoint first
    const res = await api.patch<ApiResponse<any>>(
      '/auth/change-password',
      { newPassword },
      { withCredentials: true }
    );
    if (!res.data.success) {
      throw new Error(res.data.message || 'Error cambiando contraseña');
    }
    return;
  } catch (err: any) {
    // If endpoint not found, try the alternate users route which some backends use
    if (err?.response?.status === 404) {
      try {
        const res2 = await api.patch<ApiResponse<any>>(
          '/users/change-password',
          { newPassword },
          { withCredentials: true }
        );
        if (!res2.data.success) {
          throw new Error(res2.data.message || 'Error cambiando contraseña (usuarios)');
        }
        return;
      } catch (err2: any) {
        const body2 = err2?.response?.data as Partial<ApiResponse<any>> | undefined;
        const detail2 =
          (Array.isArray(body2?.errors) && typeof (body2!.errors![0] as any)?.message === 'string'
            ? ((body2!.errors![0] as any).message as string)
            : undefined) ||
          (typeof body2?.message === 'string' ? body2.message : undefined) ||
          (err2?.response?.status ? `HTTP ${err2.response.status}` : err2?.message) ||
          'Error cambiando contraseña (usuarios)';
        throw new Error(detail2);
      }
    }

    const body = err?.response?.data as Partial<ApiResponse<any>> | undefined;
    const detail =
      (Array.isArray(body?.errors) && typeof (body!.errors![0] as any)?.message === 'string'
        ? ((body!.errors![0] as any).message as string)
        : undefined) ||
      (typeof body?.message === 'string' ? body.message : undefined) ||
      (err?.response?.status ? `HTTP ${err.response.status}` : err?.message) ||
      'Error cambiando contraseña';
    throw new Error(detail);
  }
};