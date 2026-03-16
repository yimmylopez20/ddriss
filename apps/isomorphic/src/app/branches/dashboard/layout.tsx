import HydrogenLayout from '@/layouts/hydrogen/layout';

export const metadata = {
  title: 'DDRISS | Sedes',
  description: 'Gestión de sedes',
};

export default function BranchesDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <HydrogenLayout>{children}</HydrogenLayout>;
}