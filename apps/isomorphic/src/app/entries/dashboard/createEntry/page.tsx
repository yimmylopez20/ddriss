'use client';

import Link from 'next/link';
import { Button, Title } from 'rizzui';
import { PiArrowLeftBold } from 'react-icons/pi';
import EntryForm from './entryForm';

export default function CreateEntryPage() {
  return (
    <section className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <Title as="h1" className="text-2xl font-semibold">
          Registrar nueva entrada
        </Title>
        <Link href="/entries/dashboard/tableEntry" className="inline-flex">
          <Button variant="outline">
            <PiArrowLeftBold className="me-2 size-[18px]" /> Volver
          </Button>
        </Link>
      </div>

      <EntryForm />
    </section>
  );
}
