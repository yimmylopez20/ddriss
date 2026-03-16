import HydrogenLayout from '@/layouts/hydrogen/layout';

export const metadata = {
  title: 'Dashboard | Dashboard',
  description: 'Dashboard',
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <HydrogenLayout>{children}</HydrogenLayout>;
}