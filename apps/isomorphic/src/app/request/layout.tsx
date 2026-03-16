import HydrogenLayout from '@/layouts/hydrogen/layout';

export const metadata = {
  title: 'DDRISS | Requisiciones Bodega Distrital',
  description: 'Gestión de Salidas',
};

export default function RequestDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <HydrogenLayout>{children}</HydrogenLayout>;
}