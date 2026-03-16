import CreateBranch from './create-branch';

export const metadata = {
  title: 'DDRISS | Crear Sede',
  description: 'Formulario para crear o editar sedes (incluye distritos).',
};

export default function CreateBranchPage() {
  return (
    <section className="p-6">
      <h1 className="text-2xl font-semibold mb-6">Crear Sede</h1>
      <CreateBranch />
    </section>
  );
}
