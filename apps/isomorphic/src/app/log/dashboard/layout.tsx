import HydrogenLayout from '@/layouts/hydrogen/layout';

export const metadata = {
  title: 'DDRISS | Bitacora',
  description: 'Gestión de bitacora',
};

export default function BitacoraDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <HydrogenLayout>{children}</HydrogenLayout>;
}