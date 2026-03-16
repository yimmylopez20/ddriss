import HydrogenLayout from '@/layouts/hydrogen/layout';

export const metadata = {
  title: 'DDRISS | Requisiciones Bodega Central',
  description: 'Gestión de requsiciones administrador',
};

export default function RequestAdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <HydrogenLayout>{children}</HydrogenLayout>;
}