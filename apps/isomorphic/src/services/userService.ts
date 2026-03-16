import { ApiResponse } from '@/types/api';
import { User } from '@/app/user/dashboard/tableUser/columns';
import api from './api';

const humanizeUniqueError = (msg?: string) => {
  if (!msg) return undefined;
  const m = String(msg);
  if (
    /(duplicate|duplicado|unique|constraint|violates.*unique|clave.*única|llave.*única)/i.test(m) ||
    /already.*exists/i.test(m)
  ) {
    if (/user(name)?/i.test(m)) return 'Ese nombre de usuario ya existe. Elige otro.';
    if (/mail|correo|email/i.test(m)) return 'Ese email ya está en uso. Elige otro.';
    return 'Ya existe un registro con esos datos (username o email).';
  }
  if (/409/.test(m)) {
    return 'Conflicto: ya existe un usuario con esos datos.';
  }
  return undefined;
};

export const UserService = {
  getAll: async (
    params: { activos?: 'true' | 'false'; branch_id?: number; role_id?: number } = {}
  ): Promise<User[]> => {
    const res = await api.get<ApiResponse<User[]>>('/users', { params });
    const users = Array.isArray(res.data.data)
      ? res.data.data
      : Array.isArray(res.data.message)
      ? (res.data.message as User[])
      : [];

    if (!res.data.success) {
      throw new Error('Error cargando usuarios');
    }
    return users;
  },

  getById: async (id: number): Promise<User> => {
    const res = await api.get<ApiResponse<User[]>>('/users', { params: { user_id: id } });
    const list = Array.isArray(res.data.data)
      ? res.data.data
      : Array.isArray(res.data.message)
      ? (res.data.message as User[])
      : [];
    const user = list[0];
    if (!res.data.success || !user) throw new Error('Usuario no encontrado');
    return user;
  },

  async search(
    q: string,
    opts?: {
      activos?: boolean | 'true' | 'false';
      branch_id?: number;
      role_id?: number;
      limit?: number;
    }
  ): Promise<User[]> {
    const query = (q ?? '').trim().toLowerCase();
    const limit = opts?.limit ?? 25;

    const params: Record<string, any> = {};
    if (opts?.activos !== undefined) {
      params.activos = typeof opts.activos === 'boolean' ? String(opts.activos) : opts.activos;
    }
    if (typeof opts?.branch_id === 'number') params.branch_id = opts.branch_id;
    if (typeof opts?.role_id === 'number') params.role_id = opts.role_id;

    const base = await UserService.getAll(params);
    if (!query) return base.slice(0, limit);
    const scored = base
      .map((u) => {
        const username = String((u as any)?.username ?? '').toLowerCase();
        const name = String(
          (u as any)?.name ?? `${(u as any)?.first_name ?? ''} ${(u as any)?.last_name ?? ''}`
        )
          .trim()
          .toLowerCase();
        const email = String((u as any)?.email ?? '').toLowerCase();

        let score = 99;
        if (username.startsWith(query)) score = 0;
        else if (username.includes(query)) score = 1;
        else if (name.startsWith(query)) score = 2;
        else if (name.includes(query)) score = 3;
        else if (email.startsWith(query)) score = 4;
        else if (email.includes(query)) score = 5;

        return { u, score };
      })
      .filter((x) => x.score < 99)
      .sort((a, b) => a.score - b.score)
      .slice(0, limit)
      .map((x) => x.u);

    return scored;
  },

  isUsernameTaken: async (username: string, opts?: { excludeUserId?: number }): Promise<boolean> => {
    const u = (username ?? '').trim().toLowerCase();
    if (!u) return false;
    const all = await UserService.getAll();
    return all.some(
      (x) =>
        String((x as any).username ?? '').toLowerCase() === u &&
        (opts?.excludeUserId ? (x as any).user_id !== opts.excludeUserId : true)
    );
  },

  isEmailTaken: async (email: string, opts?: { excludeUserId?: number }): Promise<boolean> => {
    const e = (email ?? '').trim().toLowerCase();
    if (!e) return false;
    const all = await UserService.getAll();
    return all.some(
      (x) =>
        String((x as any).email ?? '').toLowerCase() === e &&
        (opts?.excludeUserId ? (x as any).user_id !== opts.excludeUserId : true)
    );
  },

  checkAvailability: async (args: {
    username?: string;
    email?: string;
    excludeUserId?: number;
  }): Promise<{ usernameTaken: boolean; emailTaken: boolean }> => {
    const [uTaken, eTaken] = await Promise.all([
      args.username ? UserService.isUsernameTaken(args.username, { excludeUserId: args.excludeUserId }) : Promise.resolve(false),
      args.email ? UserService.isEmailTaken(args.email, { excludeUserId: args.excludeUserId }) : Promise.resolve(false),
    ]);
    return { usernameTaken: uTaken, emailTaken: eTaken };
  },

  create: async (userData: Partial<User>): Promise<{ user: User; tempPassword?: string }> => {
    try {
      const res = await api.post<ApiResponse<any>>('/users', userData);
      const payload = res.data.data ?? res.data.message;
      const user = payload?.user ?? payload;
      const tempPassword = payload?.tempPassword ?? undefined;
      if (!res.data.success || !user) throw new Error('Error creando usuario');
      return { user: user as User, tempPassword };
    } catch (err: any) {
      const body = err?.response?.data as Partial<ApiResponse<User>> | undefined;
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
        'Error creando usuario';

      const friendly = humanizeUniqueError(rawDetail);
      throw new Error(friendly ?? rawDetail);
    }
  },

  update: async (id: number, data: Partial<User>): Promise<User> => {
    try {
      const res = await api.patch<ApiResponse<User>>(`/users/${id}`, data);
      const user = res.data.data ?? (res.data.message as unknown as User);
      if (!res.data.success || !user) {
        throw new Error('Error actualizando usuario');
      }
      return user;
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
        'Error actualizando usuario';

      const friendly = humanizeUniqueError(rawDetail);
      throw new Error(friendly ?? rawDetail);
    }
  },

  deactivate: async (id: number): Promise<void> => {
    const res = await api.delete<ApiResponse<string>>(`/users/${id}`);
    if (!res.data.success) {
      const msg =
        (typeof res.data.message === 'string' && res.data.message) ||
        'No se pudo desactivar el usuario';
      throw new Error(msg);
    }
  },

  activate: async (id: number): Promise<void> => {
    const res = await api.patch<ApiResponse<string>>(`/users/${id}/activate`);
    if (!res.data.success) {
      const msg =
        (typeof res.data.message === 'string' && res.data.message) ||
        'No se pudo activar el usuario';
      throw new Error(msg);
    }
  },

  changeTempPassword: async (tempToken: string, newPassword: string): Promise<void> => {
    try {
      const res = await api.patch<ApiResponse<any>>(
        '/auth/change-password',
        { newPassword },
        { headers: { Authorization: `Bearer ${tempToken}` } }
      );
      if (!res.data.success) {
        throw new Error(res.data.message || 'Error cambiando contraseña temporal');
      }
      return;
    } catch (err: any) {
      if (err?.response?.status === 404) {
        try {
          const res2 = await api.patch<ApiResponse<any>>(
            '/users/change-password',
            { newPassword },
            { headers: { Authorization: `Bearer ${tempToken}` } }
          );
          if (!res2.data.success) {
            throw new Error(res2.data.message || 'Error cambiando contraseña temporal (usuarios)');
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
            'Error cambiando contraseña temporal (usuarios)';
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
        'Error cambiando contraseña temporal';
      throw new Error(detail);
    }
  },

  resetPassword: async (username: string): Promise<string> => {
    try {
      const res = await api.post<ApiResponse<any>>(
        `/users/reset-password/${encodeURIComponent(username)}`
      );
      const payload = res.data.data ?? res.data.message;
      const temp =
        typeof payload === 'string'
          ? payload
          : payload?.data ?? payload?.tempPassword ?? payload;
      if (!res.data.success || !temp)
        throw new Error(res.data.message || 'Error reseteando contraseña');
      return temp as string;
    } catch (err: any) {
      if (err?.response?.status === 404) {
        try {
          const res2 = await api.post<ApiResponse<any>>(
            `/api/users/reset-password/${encodeURIComponent(username)}`
          );
          const payload2 = res2.data.data ?? res2.data.message;
          const temp2 =
            typeof payload2 === 'string'
              ? payload2
              : payload2?.data ?? payload2?.tempPassword ?? payload2;
          if (!res2.data.success || !temp2)
            throw new Error(res2.data.message || 'Error reseteando contraseña (api)');
          return temp2 as string;
        } catch (err2: any) {
          const body2 = err2?.response?.data as Partial<ApiResponse<any>> | undefined;
          const detail2 =
            (Array.isArray(body2?.errors) && typeof (body2!.errors![0] as any)?.message === 'string'
              ? ((body2!.errors![0] as any).message as string)
              : undefined) ||
            (typeof body2?.message === 'string' ? body2.message : undefined) ||
            (err2?.response?.status ? `HTTP ${err2.response.status}` : err2?.message) ||
            'Error reseteando contraseña (api)';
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
        'Error reseteando contraseña';
      throw new Error(detail);
    }
  },

  getOnlyDistricts: async (): Promise<{ branch_id: number; branch_name: string }[]> => {
    try {
      const res = await api.get<ApiResponse<any>>(`/branches/onlyDistricts`);
      if (!res.data.success)
        throw new Error(res.data.message || 'Error cargando sedes (onlyDistricts)');
      const payload = res.data.data ?? res.data.message ?? [];
      return (Array.isArray(payload) ? (payload as any[]) : []) as {
        branch_id: number;
        branch_name: string;
      }[];
    } catch (err: any) {
      if (err?.response?.status === 404) {
        try {
          const res2 = await api.get<ApiResponse<any>>(`/api/branches/onlyDistricts`);
          if (!res2.data.success)
            throw new Error(res2.data.message || 'Error cargando sedes (onlyDistricts api)');
          const payload2 = res2.data.data ?? res2.data.message ?? [];
          return (Array.isArray(payload2) ? (payload2 as any[]) : []) as {
            branch_id: number;
            branch_name: string;
          }[];
        } catch (err2: any) {
          const body2 = err2?.response?.data as Partial<ApiResponse<any>> | undefined;
          const detail2 =
            (Array.isArray(body2?.errors) && typeof (body2!.errors![0] as any)?.message === 'string'
              ? ((body2!.errors![0] as any).message as string)
              : undefined) ||
            (typeof body2?.message === 'string' ? body2.message : undefined) ||
            (err2?.response?.status ? `HTTP ${err2.response.status}` : err2?.message) ||
            'Error cargando sedes (onlyDistricts api)';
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
        'Error cargando sedes (onlyDistricts)';
      throw new Error(detail);
    }
  },
};
