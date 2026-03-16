'use client';

import { createColumnHelper, type ColumnDef } from '@tanstack/react-table';
import Link from 'next/link';
import { Button } from 'rizzui';
import type { AverageRow } from '@/services/stockAverageService';

const ch = createColumnHelper<AverageRow>();

function fmtNum(n?: number | null) {
  const v = typeof n === 'number' ? n : Number(n);
  if (v === null || v === undefined || Number.isNaN(v)) return '-';
  return Number(v).toLocaleString('es-GT', { minimumFractionDigits: 0 });
}

type LevelCode = 'CRITICO' | 'NORMAL' | 'SOBRE' | null;

function normalizeLevel(raw?: string | null): LevelCode {
  if (!raw) return null;
  const k = raw.toString().trim().toUpperCase();
  if (k.includes('CRIT'))  return 'CRITICO';
  if (k.includes('NORM'))  return 'NORMAL';
  if (k.includes('SOBRE')) return 'SOBRE';
  return null;
}

function levelToken(code: LevelCode) {
  switch (code) {
    case 'CRITICO': return { color: 'bg-rose-600',    chip: 'bg-rose-50 text-rose-700',       text: 'CRÍTICO' };
    case 'NORMAL':  return { color: 'bg-emerald-600', chip: 'bg-emerald-50 text-emerald-700', text: 'NORMAL' };
    case 'SOBRE':   return { color: 'bg-blue-600',    chip: 'bg-blue-50 text-blue-700',       text: 'SOBREABASTECIDO' };
    default:        return { color: 'bg-gray-400',    chip: 'bg-gray-100 text-gray-700',      text: 'SIN DATOS' };
  }
}

function percentByLevel(code: LevelCode): number {
  switch (code) {
    case 'CRITICO': return 30;
    case 'NORMAL':  return 66;
    case 'SOBRE':   return 100;
    default:        return 0;
  }
}

function splitMonthsDays(input?: number | string | null) {
  if (input === null || input === undefined) return null;
  const n = typeof input === 'string' ? Number(input) : input;
  if (!Number.isFinite(n as number)) return null;
  const total = Math.max(0, n as number);
  const months = Math.floor(total);
  const days = Math.round((total - months) * 30);
  return { months, days };
}

function fmtMonthsDays(md: ReturnType<typeof splitMonthsDays>) {
  if (!md) return '—';
  const { months, days } = md;
  const mTxt = months === 1 ? '1 mes' : `${months} meses`;
  const dTxt = days === 1 ? '1 día' : `${days} días`;
  if (months === 0 && days === 0) return 'Sin cobertura';
  if (months === 0) return `Quedan ${dTxt}`;
  if (days === 0) return `Quedan ${mTxt}`;
  return `Quedan ${mTxt} con ${dTxt}`;
}

function coverageUntil(md: ReturnType<typeof splitMonthsDays>) {
  if (!md) return '—';
  const { months, days } = md;
  const d = new Date();
  d.setMonth(d.getMonth() + months);
  d.setDate(d.getDate() + days);
  return d.toLocaleDateString('es-GT', { year: 'numeric', month: '2-digit', day: '2-digit' });
}

function StockBar({ qty, level }: { qty: number; level?: string | null }) {
  const code = normalizeLevel(level);
  const p = percentByLevel(code);
  const { color } = levelToken(code);

  return (
    <div className="flex flex-col">
      <div className="h-2 w-28 rounded-full bg-gray-200">
        <div
          className={`h-2 rounded-full transition-[width] duration-300 ${color}`}
          style={{ width: `${p}%` }}
        />
      </div>
      <span className="mt-2 text-[13px] text-gray-700">{fmtNum(qty)} en stock</span>
    </div>
  );
}

export default function averageColumns(): ColumnDef<AverageRow, any>[] {
  return [
    ch.display({
      id: 'supply_info',
      header: 'INSUMO',
      size: 260,
      cell: ({ row }) => {
        const s = row.original;
        return (
          <div className="flex min-w-0 flex-col">
            <span className="truncate font-medium">{s.supply_name ?? '-'}</span>
            <span className="truncate text-xs text-gray-500">
              {s.supply_code ? `Código: ${s.supply_code}` : '—'}
            </span>
          </div>
        );
      },
    }),

    ch.display({
      id: 'branch_name',
      header: 'SEDE',
      size: 230,
      cell: ({ row }) => row.original.branch_name ?? '-',
    }),

    ch.display({
      id: 'stock_bar',
      header: 'GRÁFICO DE STOCK',
      size: 200,
      cell: ({ row }) => {
        const qty = Number(row.original.stock_quantity ?? row.original.existence ?? 0);
        const lvl = row.original.level_code
          ?? row.original.nivel_abastecimiento
          ?? row.original.level
          ?? null;
        return <StockBar qty={qty} level={lvl} />;
      },
    }),

    ch.accessor(
      (r) => {
        const num = typeof r.avg_demand === 'number'
          ? r.avg_demand
          : (typeof r.average_demand === 'string' ? Number(r.average_demand) : r.average_demand);
        return Number.isFinite(num as number) ? (num as number) : null;
      },
      {
        id: 'avg_demand',
        header: 'PROM. DEMANDA',
        size: 140,
        cell: (info) => <span>{fmtNum(info.getValue())}</span>,
      }
    ),

    ch.display({
      id: 'level',
      header: 'NIVEL',
      size: 160,
      cell: ({ row }) => {
        const lvl = row.original.level_code
          ?? row.original.nivel_abastecimiento
          ?? row.original.level
          ?? null;
        const token = levelToken(normalizeLevel(lvl));
        return (
          <span className={`inline-flex items-center gap-2 rounded-md px-2 py-1 text-sm font-medium ${token.chip}`}>
            <span className={`inline-block size-2.5 rounded-full ${token.color}`} />
            {token.text}
          </span>
        );
      },
    }),

    ch.display({
      id: 'months_left',
      header: 'MESES RESTANTES',
      size: 220,
      cell: ({ row }) => {
        const md = splitMonthsDays(row.original.meses_restantes as any);
        return <span className="text-sm">{fmtMonthsDays(md)}</span>;
      },
    }),

    ch.display({
      id: 'coverage_until',
      header: 'ABASTECIDO HASTA',
      size: 200,
      cell: ({ row }) => {
        const md = splitMonthsDays(row.original.meses_restantes as any);
        return <span className="text-sm">{coverageUntil(md)}</span>;
      },
    }),

    ch.display({
      id: 'actions',
      header: 'ACCIÓN',
      size: 120,
      cell: ({ row }) => {
        const supplyId = row.original.supply_id;
        const branchId = row.original.branch_id;
        const qs = new URLSearchParams({
          supply_id: String(supplyId ?? ''),
          branch_id: String(branchId ?? ''),
        }).toString();

        return (
          <Link href={`/stock/dashboard/tableLoteStock?${new URLSearchParams({
            supply_id: String(row.original.supply_id),
            branch_id: String(row.original.branch_id),
            }).toString()}`}>
              <Button size="sm" variant="outline" className="text-xs">
                Ver Lotes
              </Button>
          </Link>
        );
      },
    }),

    ch.accessor((r) => r.branch_id ?? null, {
      id: 'branch_id',
      header: 'branch_id',
      enableSorting: false,
      size: 1,
      filterFn: () => true,
    }),
    ch.accessor((r) => r.supply_id ?? null, {
      id: 'supply_id',
      header: 'supply_id',
      enableSorting: false,
      size: 1,
      filterFn: () => true,
    }),
    ch.accessor((r) =>
      (r.level_code
        ?? normalizeLevel(r.nivel_abastecimiento ?? r.level ?? '')
        ?? ''
      ).toString().toUpperCase(),
    {
      id: 'level_code',
      header: 'level_code',
      enableSorting: false,
      size: 1,
      filterFn: () => true,
    }),
  ];
}
