 'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { Box } from 'rizzui/box';
import { Flex } from 'rizzui/flex';
import { Text, Title } from 'rizzui/typography';
import ReportService from '@/services/reportService';

export default function WelcomeBanner() {
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        setError(null);
      const res = await ReportService.getMyReport();
      console.log('getMyReport result', res);
      if (!mounted) return;
      const normalized = (res && (res as any).data && ((res as any).success !== undefined)) ? (res as any).data : res;
      console.log("resultado normalizado", res)
      setData(normalized);
      } catch (err: any) {
        console.error('WelcomeBanner: getMyReport error', err);
        if (mounted) setError(err?.message || 'Error al obtener datos');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  const user = data?.user ?? { name: 'Usuario', handle: '', avatar: '' };
  const role = data?.role ?? '';
  const warehouse = data?.warehouse ?? ({} as any);
  const rep = data?.representative ?? ({} as any);

  if (loading) {
    return (
      <Flex className="relative z-[1] flex-col justify-center items-center overflow-hidden rounded-xl bg-[linear-gradient(268.48deg,#2F72EB_0%,#0090c1_94.14%)] p-10">
        <div className="text-white opacity-90">Cargando información de la bodega…</div>
      </Flex>
    );
  }
  if (error) {
    return (
      <Flex className="relative z-[1] flex-col justify-center items-center overflow-hidden rounded-xl bg-[linear-gradient(268.48deg,#2F72EB_0%,#0090c1_94.14%)] p-6">
        <div className="text-white mb-3">No se pudo cargar la información de la bodega: {error}</div>
        <div className="flex gap-2">
          <button
            className="rounded bg-white/10 text-white px-3 py-1"
            onClick={async () => {
              setLoading(true);
              setError(null);
              try {
                const res = await ReportService.getMyReport();
                const normalized = (res && (res as any).data && ((res as any).success !== undefined)) ? (res as any).data : res;
                setData(normalized);
              } catch (err: any) {
                console.error('Retry getMyReport error', err);
                setError(err?.message || 'Error al obtener datos');
              } finally {
                setLoading(false);
              }
            }}
          >
            Reintentar
          </button>
        </div>
      </Flex>
    );
  }
  return (
    <Flex className="relative z-[1] flex-col justify-between overflow-hidden rounded-xl p-5 @3xl:px-[30px] @3xl:py-8" style={{ background: 'linear-gradient(90deg,#243068 0%,#0a1550 60%,#000c52 100%)' }}>
      {/* background image kept below the decorative layers */}
      <Box className="absolute inset-0 -z-[20] hidden @xl:block">
        <Image
          src="https://isomorphic-furyroad.s3.amazonaws.com/public/welcome-bg.webp"
          alt="welcome background"
          fill
          className="object-cover object-center"
        />
      </Box>

      {/* layered translucent bands to create pale -> dark overlap effect */}
      <div className="pointer-events-none absolute inset-0 -z-[10]">
        {/* pale top-left band (soft navy tint) */}
        <div className="absolute -top-8 -left-16 w-[120%] h-40 bg-[rgba(0,12,82,0.06)] rounded-tr-[80px] transform -skew-y-6" />
        {/* mid pale band (slightly stronger) */}
        <div className="absolute top-12 left-0 w-[110%] h-56 bg-[rgba(0,12,82,0.12)] rounded-tr-[60px] transform -skew-y-3" />
        {/* darker lower-right band (deep navy shadow) */}
        <div className="absolute -bottom-6 right-0 w-[90%] h-64 bg-[rgba(0,6,40,0.14)] rounded-tl-[90px] transform skew-y-4" />
        {/* subtle diagonal overlay */}
        <div className="absolute bottom-0 left-0 w-full h-12 bg-gradient-to-t from-[rgba(0,6,40,0.14)] to-transparent" />
      </div>

      <Flex direction="col" gap="2">
        <div className="flex items-baseline gap-4">
          <Title as="h3" className="font-inter font-semibold text-white">
            Bienvenido de vuelta
          </Title>
          <span className="text-sm text-white/90">·</span>
          <span className="text-sm text-white/90">{role}</span>
        </div>
        <Text className="text-white text-opacity-80">
          Información de la bodega: <strong>{warehouse.name}</strong> — {warehouse.municipality} ({warehouse.branch_type})
        </Text>
      </Flex>

      <div className="mt-5">
        <div className="flex items-start gap-8">

          <div className="flex-shrink-0">
            <div className="relative w-20 h-20 rounded-full overflow-hidden bg-gray-100 flex items-center justify-center">
              <Image src="/ddriss/bodega.webp" alt="user avatar" fill className="object-cover" />
            </div>
          </div>

          <div className="w-1/3">
            <Title as="h4" className="text-nowrap font-inter font-semibold text-white">
              {user.name}
            </Title>
            <Text as="span" className="mt-1 text-sm text-white text-opacity-80 block">
              {user.handle}
            </Text>
            <div className="mt-2 text-sm text-white text-opacity-85">Rol: <strong>{role}</strong></div>
          </div>

          <div className="flex-1">
            <div className="w-full">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-12 sm:gap-20 items-start justify-items-center text-white">
                <div className="text-center sm:text-right">
                  <div className="text-sm">Bodega</div>
                  <div className="font-semibold text-2xl">{warehouse.name}</div>
                  <div className="text-sm">{warehouse.municipality}</div>
                </div>

                <div className="text-center sm:text-right">
                  <div className="text-sm">Representante</div>
                  <div className="font-semibold text-2xl">{rep.name}</div>
                  <div className="text-sm"><a className="underline whitespace-nowrap" href={`tel:${rep.phone}`}>{rep.phone}</a></div>
                </div>

                <div className="text-center sm:text-right">
                  <div className="text-sm">Tipo de sede</div>
                  <div className="font-semibold text-2xl">{warehouse.branch_type}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Flex>
  );
}
