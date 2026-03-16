'use client';

import { useEffect, useState } from 'react';
import Table from '@core/components/table';
import { useTanStackTable } from '@core/components/table/custom/use-TanStack-Table';
import { TableVariantProps } from 'rizzui';
import { basicRoleColumns, Role } from './column';
import { RolService } from '@/services/rolService';

export default function ReadRoles({
  stickyHeader = false,
  variants = 'modern',
}: {
  stickyHeader?: boolean;
  variants?: TableVariantProps;
}) {
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const { table, setData } = useTanStackTable<Role>({
    tableData: [],
    columnConfig: basicRoleColumns,
    options: {
      autoResetPageIndex: false,
      initialState: {
        pagination: {
          pageIndex: 0,
          pageSize: stickyHeader ? 9999 : 10,
        },
      },
      meta: {
        handleDeleteRow: (row: Role) => {
          setData((prev) => prev.filter((r) => r.role_id !== row.role_id));
        },
      },
      enableColumnResizing: false,
    },
  });

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        setErr(null);
        const roles = await RolService.getAll();
        if (!mounted) return;
        setData(roles);
        if (stickyHeader) table.setPageSize(roles.length || 1);
      } catch (e: any) {
        if (!mounted) return;
        setErr(e?.message || 'Error cargando roles');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [setData, stickyHeader, table]);

  if (loading) return <div>Cargando roles…</div>;
  if (err) return <div>Error: {err}</div>;

  return <Table table={table} stickyHeader={stickyHeader} variant={variants} />;
}
