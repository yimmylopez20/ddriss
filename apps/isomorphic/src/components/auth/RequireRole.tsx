"use client";

import React, { ReactNode } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Box } from "rizzui";

type Props = {
  forbiddenRoles?: string[];
  forbiddenRoleIds?: number[];
  fallback?: ReactNode;
  children: ReactNode;
};

export default function RequireRole({ forbiddenRoles = [], forbiddenRoleIds = [], fallback = null, children }: Props) {
  const { user, loading } = useAuth();

  if (loading) return <div className="p-4"><Box></Box></div>;

  if (!user) return <>{fallback ?? null}</>;

  const roleName = (user as any)?.role_name ?? (user as any)?.role ?? null;
  const roleId = (user as any)?.role_id ?? (user as any)?.roleId ?? null;

  const forbiddenByName = forbiddenRoles && roleName && forbiddenRoles.includes(roleName);
  const forbiddenById = forbiddenRoleIds && roleId && forbiddenRoleIds.includes(Number(roleId));

  if (forbiddenByName || forbiddenById) {
    return (
      <>{
        fallback ?? (
          <div className="p-6 border border-muted rounded bg-muted/5">
            <h3 className="text-lg font-semibold">Acceso denegado</h3>
            <p className="text-sm mt-2">No tienes permisos para ver esta sección.</p>
          </div>
        )
      }</>
    );
  }

  return <>{children}</>;
}
