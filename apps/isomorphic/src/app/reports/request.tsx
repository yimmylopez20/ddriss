 'use client';

import WidgetCard from '@core/components/cards/widget-card';
import { Title } from 'rizzui';
import cn from '@core/utils/class-names';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Sector } from 'recharts';
import axios from 'axios';
import ReportService from '@/services/reportService';


const COLORS = ['#000c52', '#005f8f', '#ffc600', '#FB8500'];

function normalizeChart(arr: any[]) {
  return (arr || []).map((r: any) => ({
    name: String(r?.name ?? ''),
    value: Number(r?.value ?? 0) || 0,
  }));
}

function unwrapReportPayload(payload: any) {
  let current = payload;
  for (let depth = 0; depth < 4; depth += 1) {
    if (!current || typeof current !== 'object' || Array.isArray(current)) {
      return {};
    }
    if (current.chart || current.summary || current.visitors != null) {
      return current;
    }
    if ('data' in current) {
      current = current.data;
      continue;
    }
    if ('payload' in current) {
      current = current.payload;
      continue;
    }
    if ('body' in current) {
      current = current.body;
      continue;
    }
    break;
  }
  return current ?? {};
}

function formatNumber(value: number, decimals = 0) {
  const num = typeof value === 'number' ? value : Number(value ?? 0);
  const safe = Number.isFinite(num) ? num : 0;
  return new Intl.NumberFormat('es-GT', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safe);
}

const monthNames = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];

const renderActiveShape = (props: any) => {
  const RADIAN = Math.PI / 180;
  const { cx, cy, outerRadius, startAngle, endAngle, midAngle } = props;
  const sin = Math.sin(-RADIAN * midAngle);
  const cos = Math.cos(-RADIAN * midAngle);
  const sx = cx + (outerRadius - 100) * cos;
  const sy = cy + (outerRadius - 100) * sin;
  return (
    <Sector
      cx={sx}
      cy={sy}
      cornerRadius={5}
      innerRadius={50}
      outerRadius={120}
      startAngle={startAngle}
      endAngle={endAngle}
      fill={props.fill}
    />
  );
};

export default function Patients({ className }: { className?: string }) {
  const [activeIndex, setActiveIndex] = useState(1);
  const [chartData, setChartData] = useState<any[]>([]);
  const [visitors, setVisitors] = useState<number | null>(null);
  const [summary, setSummary] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const currentDate = useMemo(() => {
    const d = new Date();
    if (d.getDate() >= 26) {
      return new Date(d.getFullYear(), d.getMonth() + 1, 1);
    }
    return d;
  }, []);

  const selectedMonth = useMemo(() => {
    const y = currentDate.getFullYear();
    const m = currentDate.getMonth();
    return `${y}-${String(m + 1).padStart(2, '0')}`;
  }, [currentDate]);

  const selectedMonthLabel = useMemo(
    () => `${monthNames[currentDate.getMonth()]} ${currentDate.getFullYear()}`,
    [currentDate]
  );

  useEffect(() => {
    let mounted = true;
    const fetchData = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const [yStr, mStr] = selectedMonth.split('-');
        const year = parseInt(yStr, 10);
        const month = parseInt(mStr, 10);

        const body = await ReportService.getRequestPercentages(month, year);
        console.log('[RequestsWidget] backend body', body);
        const report = unwrapReportPayload(body);
        if (!mounted) return;
        const nextChart = normalizeChart(report.chart ?? []);
        setChartData(nextChart);
        const visitorsValue = report.visitors ?? 0;
        setVisitors(typeof visitorsValue === 'number' ? visitorsValue : Number(visitorsValue));
        setSummary(report.summary ? { ...report.summary } : null);
        setActiveIndex(nextChart.length > 1 ? 1 : 0);
        setIsLoading(false);
      } catch (err) {
        console.error('ReportService.getRequestPercentages failed, falling back to mock', err);

        try {
          const url = `${window.location.origin}/api/mock/requests`;
          const res = await axios.get(url);
          if (!mounted) return;
          const payload = res.data?.data ?? res.data;
          const report = unwrapReportPayload(payload);
          if (report) {
            const nextChart = normalizeChart(report.chart ?? []);
            setChartData(nextChart);
            const visitorsValue = report.visitors ?? 0;
            setVisitors(typeof visitorsValue === 'number' ? visitorsValue : Number(visitorsValue));
            setSummary(report.summary ? { ...report.summary } : null);
            setActiveIndex(nextChart.length > 1 ? 1 : 0);
          }
          if (mounted) setIsLoading(false);
        } catch (err2) {
          console.error('Failed to load requests report (mock)', err2);
          if (mounted) {
            setIsLoading(false);
            setError('No se pudo cargar el reporte de solicitudes');
          }
        }
      }
    };

    fetchData();
    return () => {
      mounted = false;
    };
  }, [selectedMonth]);

  useEffect(() => {
    console.log('[RequestsWidget] chartData updated', selectedMonth, chartData);
    if (activeIndex >= chartData.length) setActiveIndex(0);
  }, [chartData, selectedMonth]);

  const onMouseOver = useCallback((_: any, index: number) => {
    setActiveIndex(index);
  }, []);
  const onMouseLeave = useCallback(() => {
    setActiveIndex(0);
  }, []);

  const summaryCounts = useMemo(() => {
    if (!summary) return {} as Record<string, number>;
    return {
      Enviadas: summary.enviadas ?? 0,
      Autorizadas: summary.autorizadas ?? 0,
      'Lista para entregar': summary.lista_para_entregar ?? 0,
      Completadas: summary.completadas ?? 0,
    } as Record<string, number>;
  }, [summary]);

  const visitorsDisplay = useMemo(() => {
    if (visitors != null) {
      return formatNumber(visitors);
    }
    return isLoading ? 'Cargando…' : '—';
  }, [visitors, isLoading]);

  return (
    <WidgetCard
      title="Solicitudes de bodega"
      titleClassName="text-gray-800 sm:text-lg font-inter"
      headerClassName="items-center"
      className={cn('@container', className)}
      action={<span className="rounded-lg border border-gray-200 px-3 py-1 text-xs text-gray-600">{selectedMonthLabel}</span>}
    >
      {error ? (
        <div className="p-6 text-center text-sm text-gray-600">{error}</div>
      ) : (
      <div className="h-full items-center gap-4 @sm:flex">
        <div className="relative h-[300px] w-full after:absolute after:inset-1/2 after:h-20 after:w-20 after:-translate-x-1/2 after:-translate-y-1/2 after:rounded-full after:border after:border-dashed after:border-gray-300 @sm:w-3/5 @sm:py-3 rtl:after:translate-x-1/2">
          <ResponsiveContainer width="100%" height="100%" key={`${selectedMonth}-${chartData.length}`}>
            <PieChart className="w-20 [&_.recharts-layer:focus]:outline-none [&_.recharts-sector:focus]:outline-none dark:[&_.recharts-text.recharts-label]:first-of-type:fill-white">
                <Pie
                  activeIndex={activeIndex}
                  key={JSON.stringify(chartData)}
                  data={chartData}
                  nameKey="name"
                  cornerRadius={10}
                  innerRadius={55}
                  outerRadius={100}
                  paddingAngle={5}
                  stroke="rgba(0,0,0,0)"
                  dataKey="value"
                  activeShape={renderActiveShape}
                  onMouseOver={onMouseOver}
                  onMouseLeave={onMouseLeave}
                >
                  {chartData.map((_, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Pie>
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="@sm:w-2/5 @sm:ps-2">
          <div className="mb-4 mt-1">
            <div className="mb-1.5 text-gray-700">Solicitudes hechas</div>
            <Title as="h2" className="font-inter font-bold text-gray-900">
              {visitorsDisplay}
            </Title>
          </div>
          <div className="">
            {chartData.length ? (
              <>
                {chartData.map((item, index) => (
                  <Detail
                    key={item.name}
                    color={COLORS[index % COLORS.length]}
                    text={item.name}
                    percent={item.value}
                    count={summaryCounts[item.name]}
                  />
                ))}
              </>
            ) : (
              <div className="text-sm text-gray-500">
                {isLoading ? 'Cargando reporte…' : 'Sin datos para este mes'}
              </div>
            )}
          </div>
        </div>
      </div>
      )}
    </WidgetCard>
  );
}

function Detail({
  color,
  text,
  percent,
  count,
}: {
  color: string;
  text: string;
  percent: number;
  count?: number;
}) {
  return (
    <div className="flex justify-between gap-2 border-b border-gray-100 py-3 last:border-b-0">
      <div className="col-span-3 flex items-center justify-start gap-1.5">
        <span style={{ background: color }} className="block h-3 w-3 rounded" />
        <div>
          <p className="text-gray-600">{text}</p>
          {typeof count === 'number' && !Number.isNaN(count) ? (
            <p className="text-xs text-gray-500">{formatNumber(count)} solicitudes</p>
          ) : null}
        </div>
      </div>
      <span
        style={{ borderColor: color }}
        className="rounded-full border-2 px-2 font-semibold text-gray-700"
      >
        {formatNumber(percent, 2)}%
      </span>
    </div>
  );
}
