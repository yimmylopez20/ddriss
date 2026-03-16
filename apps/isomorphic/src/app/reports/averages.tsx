 'use client';

import { cashFlowLegend } from '@/data/financial-data';
import WidgetCard from '@core/components/cards/widget-card';
import { CustomTooltip } from '@core/components/charts/custom-tooltip';
import TrendingUpIcon from '@core/components/icons/trending-up';
import cn from '@core/utils/class-names';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Title } from 'rizzui';
import SupplyComboBox from '@/components/inputs/SupplyComboBox';
import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import ReportService from '@/services/reportService';

type SeriesPoint = { label: string; income: number; outgoing: number };

const monthNames = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];

const CASH_FLOW_COLORS = ['#005f8f', '#ffc600'];

export default function CashFlow({ className }: { className?: string }) {
  const [supplyId, setSupplyId] = useState<number | ''>('');
  const [series, setSeries] = useState<SeriesPoint[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const fetchData = async () => {
      setIsLoading(true);
      setError(null);
      try {

        const body = await ReportService.getSupplyMonthlyFlows(Number(supplyId || 1));
        const payload = body ?? {};
        const s = payload?.months ?? payload?.series ?? [];
        const mapped = Array.isArray(s)
          ? s.map((p: any) => {

              if (p && (p.month || p.entrada || p.salida)) {
                const m = Number(p.month ?? p.mes ?? 0);
                const label = m >= 1 && m <= 12 ? monthNames[m - 1] : String(p.label ?? p.mes ?? '');
                return { label, income: Number(p.entrada ?? p.income ?? 0), outgoing: Number(p.salida ?? p.outgoing ?? 0) };
              }

              return { label: String(p.label ?? ''), income: Number(p.income ?? p.entrada ?? 0), outgoing: Number(p.outgoing ?? p.salida ?? 0) };
            })
          : [];
        if (mounted) setSeries(mapped);
      } catch (err) {
        console.error('ReportService.getSupplyMonthlyFlows failed, falling back to mock', err);

        try {
          const url = `${window.location.origin}/api/mock/averages`;
          const res = await axios.get(url, { params: { supply_id: supplyId || 1 } });
          const payload = res.data?.data ?? res.data;
          const s = payload?.series ?? payload?.months ?? [];
          const mapped = Array.isArray(s)
            ? s.map((p: any) => {
                if (p && (p.month || p.entrada || p.salida)) {
                  const m = Number(p.month ?? p.mes ?? 0);
                  const label = m >= 1 && m <= 12 ? monthNames[m - 1] : String(p.label ?? p.mes ?? '');
                  return { label, income: Number(p.entrada ?? p.income ?? 0), outgoing: Number(p.salida ?? p.outgoing ?? 0) };
                }
                return { label: String(p.label ?? ''), income: Number(p.income ?? p.entrada ?? 0), outgoing: Number(p.outgoing ?? p.salida ?? 0) };
              })
            : [];
          if (mounted) setSeries(mapped);
        } catch (err2) {
          console.error('Failed to load averages (mock)', err2);
          if (mounted) setError('No se pudo cargar los promedios');
        }
      } finally {
        if (mounted) setIsLoading(false);
      }
    };
    fetchData();
    return () => { mounted = false; };
  }, [supplyId]);

  const totalIncome = useMemo(() => series.reduce((s, it) => s + (it.income || 0), 0), [series]);
  const totalOutgoing = useMemo(() => series.reduce((s, it) => s + (it.outgoing || 0), 0), [series]);

  return (
    <WidgetCard
      title="Entradas / Salidas por Insumo"
      titleClassName="text-gray-700 font-normal sm:text-sm font-inter"
      headerClassName="items-center"
      className={cn('min-h-[28rem]', className)}
      action={
        <div className="flex gap-4 items-center">
          <div className="hidden @[28rem]:inline-flex">
            <CustomLegend />
          </div>
          <SupplyComboBox
            value={supplyId || ''}
            onChange={(next) => setSupplyId(next ?? '')}
            placeholder="Buscar insumo..."
            activos={true}
            className="w-44"
            inputClassName="h-9 w-full"
            limit={20}
          />

        </div>
      }
    >
      <div className="mb-3 mt-1 flex items-center gap-2 @[28rem]:mb-4">
        <Title as="h2" className="font-semibold">{`Entradas ${totalIncome} — Salidas ${totalOutgoing}`}</Title>
        <span className="flex items-center gap-1 text-green-dark">
          <TrendingUpIcon className="h-auto w-5" />
          <span className="font-medium leading-none"> resumen</span>
        </span>
      </div>
      <CustomLegend className="-mt-0 mb-4 inline-flex @[28rem]:hidden" />
      <div className="w-full lg:mt-7">
        <div className="custom-scrollbar overflow-x-auto scroll-smooth -mb-3 pb-3">
          <div className="h-[24rem] w-full pt-6 @lg:pt-8">
            {isLoading ? (
              <div className="flex items-center justify-center h-full">Cargando…</div>
            ) : error ? (
              <div className="text-center text-red-500">{error}</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%" minWidth={700}>
                <ComposedChart
                  barGap={8}
                  data={series}
                  margin={{ left: -20, top: 20 }}
                  className="[&_.recharts-tooltip-cursor]:fill-opacity-20 dark:[&_.recharts-tooltip-cursor]:fill-opacity-10 [&_.recharts-bar]:translate-x-4 [&_.recharts-cartesian-axis-tick-value]:fill-gray-500 [&_.recharts-cartesian-axis.yAxis]:-translate-y-3 [&_.recharts-cartesian-axis.yAxis]:translate-x-2.5 rtl:[&_.recharts-cartesian-axis.yAxis]:-translate-x-12 [&_.recharts-xAxis.xAxis]:translate-x-[14px] [&_.recharts-xAxis.xAxis]:translate-y-2.5 [&_path.recharts-rectangle]:!stroke-none"
                >
                  <CartesianGrid vertical={false} strokeOpacity={0.435} strokeDasharray="8 10" />
                  <XAxis dataKey="label" axisLine={false} tickLine={false} />
                  <YAxis axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} cursor={false} />
                  <Bar dataKey="income" fill={CASH_FLOW_COLORS[0]} barSize={28} radius={[4,4,0,0]} />
                  <Bar type="natural" dataKey="outgoing" fill={CASH_FLOW_COLORS[1]} barSize={28} radius={[4,4,0,0]} />
                </ComposedChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </WidgetCard>
  );
}

function CustomLegend({ className }: { className?: string }) {
  return (
    <div className={cn('mt-2 flex flex-wrap items-start gap-3 lg:gap-7', className)}>
      {cashFlowLegend.map((item, index) => (
        <div key={item.name} className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-full" style={{ backgroundColor: CASH_FLOW_COLORS[index] }} />
          <span>{item.name}</span>
        </div>
      ))}
    </div>
  );
}
