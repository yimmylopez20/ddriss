import Index from '@/app/user/dashboard/tableUser/index';

export const metadata = {
  title: 'DDRISS | Usuarios',
  description: 'Tabla dinámica con los usuarios registrados en el sistema.',
};

export default function UsersTablePage() {
  return (
    <section className="p-6">
      <h1 className="text-2xl font-semibold mb-6">Gestión de Usuarios</h1>
      <Index />
    </section>
  );
}