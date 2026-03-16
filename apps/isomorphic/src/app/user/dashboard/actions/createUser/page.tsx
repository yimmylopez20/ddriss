import CreateUserForm from './create-user';

export const metadata = {
  title: 'Crear usuario | Dashboard',
  description: 'Formulario para crear usuarios.',
};

export default function CreateUserPage() {
  return (
    <section className="p-6">
      <h1 className="text-2xl font-semibold mb-6">Crear Usuario</h1>
      <CreateUserForm />
    </section>
  );
}