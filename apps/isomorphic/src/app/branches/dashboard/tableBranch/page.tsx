import Index from '@/app/branches/dashboard/tableBranch/index';

export const metadata = {
  title: 'DDRISS | Sedes',
  description: 'Tabla dinámica con las sedes registradas en el sistema (bodegas y distritos).',
};

export default function BranchesPage() {
  return (
    <section className="p-6">
      <h1 className="text-2xl font-semibold mb-6">Gestión de Sedes</h1>
      <Index />
    </section>
  );
}
