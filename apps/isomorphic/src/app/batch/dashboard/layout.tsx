import HydrogenLayout from '@/layouts/hydrogen/layout';

export const metadata = {
  title: 'DDRISS | Lotes ',
  description: 'Gestión de lotes',
};

export default function LotesDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <HydrogenLayout>{children}</HydrogenLayout>;
}