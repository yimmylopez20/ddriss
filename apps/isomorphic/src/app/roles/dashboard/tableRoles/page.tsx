'use client';

import ReadRoles from './readRoles';

export default function Page() {
  return (
    <section className="p-6">
      <h1 className="text-2xl font-semibold mb-6">Roles</h1>
      <ReadRoles />
    </section>
  );
}
