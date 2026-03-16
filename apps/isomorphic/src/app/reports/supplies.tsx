 'use client';

import WidgetCard from '@core/components/cards/widget-card';
import DropdownAction from '@core/components/charts/dropdown-action';
import TrendingUpIcon from '@core/components/icons/trending-up';
import cn from '@core/utils/class-names';
import { formatNumber } from '@core/utils/format-number';
import {
  Bar,
  ComposedChart,
  LabelList,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from 'recharts';
import { Title } from 'rizzui';
import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import ReportService from '@/services/reportService';

const DEFAULT_COLORS = ['#00d5e0', '#ffc600', '#00a1c2', '#FB8500', '#000c52', '#005f8f'];

const STATIC_FALLBACK = [
  { name: 'Guantes de látex', total: 420, fill: DEFAULT_COLORS[0] },
  { name: 'Mascarillas N95', total: 365, fill: DEFAULT_COLORS[1] },
  { name: 'Jeringas 5ml', total: 312, fill: DEFAULT_COLORS[2] },
  { name: 'Alcohol en gel 500ml', total: 288, fill: DEFAULT_COLORS[3] },
  { name: 'Gasas estériles', total: 240, fill: DEFAULT_COLORS[4] },
  { name: 'Venda elástica', total: 190, fill: DEFAULT_COLORS[5] },
];

function unwrapPayload(payload: any) {
  let current = payload;
  for (let i = 0; i < 4; i++) {
    if (!current || typeof current !== 'object' || Array.isArray(current)) return current;
    if (Array.isArray(current)) return current;
    if (current.supplies || current.items || (Array.isArray(current) && current.length)) return current;
    if ('data' in current) current = current.data;
    else if ('payload' in current) current = current.payload;
    else if ('body' in current) current = current.body;
    else break;
  }
  return current;
}

export default function SuppliesReport({ className }: { className?: string }) {
  const [data, setData] = useState<Array<{ name: string; total: number; fill?: string }>>(STATIC_FALLBACK);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const currentDate = useMemo(() => {
    const d = new Date();
    if (d.getDate() >= 26) {
      return new Date(d.getFullYear(), d.getMonth() + 1, 1);
    }
    return d;
  }, []);

  const month = useMemo(() => currentDate.getMonth() + 1, [currentDate]);
  const year = useMemo(() => currentDate.getFullYear(), [currentDate]);

  useEffect(() => {
    let mounted = true;
    const fetchTopSupplies = async () => {
      setIsLoading(true);
      setError(null);
      try {
        setIsLoading(true);
        setError(null);
        // call the backend via ReportService (uses project api client with auth)
        const body = await ReportService.getTopSupplies(month, year);
        const report = unwrapPayload(body) ?? body;
        const supplies = report?.supplies ?? report;
        if (Array.isArray(supplies) && supplies.length) {
          const mapped = (supplies as any[]).slice(0, 6).map((s, idx) => ({
            name: String(s.name ?? s.insumo ?? '—'),
            total: Number(s.quantity ?? s.total ?? 0),
            fill: DEFAULT_COLORS[idx % DEFAULT_COLORS.length],
          }));
          if (mounted) setData(mapped);
        }
      } catch (err) {
        console.error('ReportService.getTopSupplies failed, falling back to mock', err);
        try {
          const url = `${window.location.origin}/api/mock/supplies`;
          const res = await axios.get(url, { params: { month, year } });
          const payload = res.data?.data ?? res.data;
          const body = unwrapPayload(payload) ?? payload;
          const supplies = body?.supplies ?? body;
          if (Array.isArray(supplies) && supplies.length) {
            const mapped = (supplies as any[]).slice(0, 6).map((s, idx) => ({
              name: String(s.name ?? s.insumo ?? '—'),
              total: Number(s.quantity ?? s.total ?? 0),
              fill: DEFAULT_COLORS[idx % DEFAULT_COLORS.length],
            }));
            if (mounted) setData(mapped);
          }
        } catch (err2) {
          console.error('Failed to load supplies report (mock)', err2);
          if (mounted) setError('No se pudo cargar los insumos');
        } finally {
          if (mounted) setIsLoading(false);
        }
      }
    };
    fetchTopSupplies();
    return () => { mounted = false; };
  }, [month, year]);

  const totalRequested = useMemo(() => data.reduce((s, it) => s + (it.total || 0), 0), [data]);

  function handleChange(_: string) {
    // placeholder for future view options
  }

  return (
    <WidgetCard
      title="Top 6 insumos más solicitados"
      titleClassName="text-gray-700 font-normal sm:text-sm font-inter"
      headerClassName="items-center"
      className={cn('@container', className)}
      action={<div className="rounded-lg border border-gray-200 px-3 py-1 text-xs text-gray-600">{`${month}/${year}`}</div>}
    >
      <div className="mb-4 mt-2 flex items-center gap-2 @lg:mt-1">
        <Title as="h2" className="font-inter font-bold">{formatNumber(totalRequested)}</Title>
        <span className="flex items-center gap-1 text-green-dark">
          <TrendingUpIcon className="h-auto w-5" />
          <span className="font-semibold leading-none"> top mensual</span>
        </span>
      </div>

      <div className='custom-scrollbar overflow-x-auto scroll-smooth'>
        <div className="h-[20rem] w-full pt-1">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              layout="vertical"
              data={data}
              className="[&_.recharts-tooltip-cursor]:fill-opacity-20 dark:[&_.recharts-tooltip-cursor]:fill-opacity-10 [&_.recharts-cartesian-axis-tick-value]:fill-gray-300 dark:[&_.recharts-cartesian-axis-tick-value]:fill-gray-700 [&_path.recharts-rectangle]:!stroke-none"
            >
              <XAxis type="number" axisLine={false} tickLine={false} hide={true} />
              <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} style={{ fontSize: 13, fontWeight: 500 }} width={180} className="rtl:-translate-x-24 [&_.recharts-text]:fill-gray-700" />
              <Bar dataKey="total" barSize={28} radius={[50, 50, 50, 50]}>
                <LabelList position="right" dataKey="total" content={<CustomizedLabel />} />
              </Bar>
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
    </WidgetCard>
  );
}

function CustomizedLabel(props: any) {
  const { x, y, width, height, value } = props;
  const radius = 10;

  return (
    <g>
      <rect x={x + width - 44} y={y + 4} width={40} height={height - 8} rx={radius} fill="#ffffff" />
      <text y={y + 1 + height / 2} x={x + width - 24} fill="currentColor" className="text-[13px] font-medium text-gray-800 dark:text-gray-200" textAnchor="middle" dominantBaseline="middle">{formatNumber(value)}</text>
    </g>
  );
}
