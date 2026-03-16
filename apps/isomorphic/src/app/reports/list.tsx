'use client';

import WidgetCard from '@core/components/cards/widget-card';
import cn from '@core/utils/class-names';
import Link from 'next/link';
import { Box, Button, Flex, Progressbar, Text } from 'rizzui';
import { useEffect, useState } from 'react';
import axios from 'axios';
import ReportService from '@/services/reportService';

type ReqItem = {
  id: number;
  requisition_number: string;
  branch: string;
  progress: number;
};

export default function ProjectClientList({ className }: { className?: string }) {
  const [items, setItems] = useState<ReqItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const fetchList = async () => {
      setLoading(true);
      setError(null);
      try {
        // attempt to get latest requests from backend (authenticated)
        const body = await ReportService.getLatestRequestsBySender();
        const payload = body?.requisitions ?? body?.items ?? body ?? [];
        const mapped = Array.isArray(payload)
          ? payload.slice(0, 6).map((s: any, idx: number) => ({
              id: s.id ?? idx,
              requisition_number: s.requisition_number ?? s.requisitionNumber ?? s.number ?? '—',
              branch: s.branch ?? (s.branch_receiver?.branch_name) ?? s.sede ?? '—',
              progress: Number(s.progress ?? s.percentage ?? s.workProgress ?? 0),
            }))
          : [];
        if (mounted) setItems(mapped);
      } catch (err) {
        console.error('ReportService.getLatestRequestsBySender failed, falling back to mock', err);
        try {
          const url = `${window.location.origin}/api/mock/requisitions`;
          const res = await axios.get(url);
          const payload = res.data?.data ?? res.data;
          const list = payload?.requisitions ?? payload?.items ?? payload ?? [];
          const mapped = Array.isArray(list)
            ? list.slice(0, 6).map((s: any, idx: number) => ({
                id: s.id ?? idx,
                requisition_number: s.requisition_number ?? s.requisitionNumber ?? s.number ?? '—',
                branch: s.branch ?? s.sede ?? '—',
                progress: Number(s.progress ?? s.workProgress ?? s.percentage ?? 0),
              }))
            : [];
          if (mounted) setItems(mapped);
        } catch (err2) {
          console.error('Failed to load requisitions (mock)', err2);
          if (mounted) setError('No se pudo cargar la lista de requisiciones');
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };
    fetchList();
    return () => { mounted = false; };
  }, []);

  return (
    <>
      <WidgetCard
        title="Requisiciones recientes"
        headerClassName="items-center"
        className={cn('@container dark:bg-gray-100/50', className)}
      >
        <div className="custom-scrollbar overflow-x-auto scroll-smooth -me-2 mt-6 h-[24rem] pe-2">
          <Box className="space-y-3.5">
            {loading ? (
              <div className="p-4 text-sm text-gray-500">Cargando requisiciones…</div>
            ) : error ? (
              <div className="p-4 text-sm text-red-500">{error}</div>
            ) : (
              items.map((it) => (
                <Box
                  key={it.id}
                  className="space-y-4 rounded-lg border border-muted/50 px-4 py-3 @lg:flex @lg:items-center @lg:justify-between @lg:space-y-0"
                >
                  <Flex align="center">
                    <Box className="space-y-0.5">
                      <Text className="flex items-center gap-2 text-gray-700">
                        <strong>{it.requisition_number}</strong>
                      </Text>
                      <Text className="text-sm text-gray-600">{it.branch}</Text>
                    </Box>
                  </Flex>
                  {/* custom progress bar to allow exact brand color (#FB8500) */}
                  <div className="@lg:max-w-44 w-full flex items-center gap-3">
                    <div className="relative h-2.5 w-full overflow-hidden rounded bg-muted/30">
                      <div
                        className="absolute left-0 top-0 h-full"
                        style={{ width: `${Math.max(0, Math.min(100, Number(it.progress || 0)))}%`, backgroundColor: '#FB8500' }}
                      />
                    </div>
                    <div className="w-12 text-right text-sm text-gray-600">{`${it.progress}%`}</div>
                  </div>
                </Box>
              ))
            )}
          </Box>
        </div>
      </WidgetCard>
    </>
  );
}
