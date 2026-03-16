import { Suspense } from 'react';
import LoteStockPageClient from './page.client';

export default function LoteStockPage() {
  return (
    <Suspense fallback={<div className="p-6">Cargando...</div>}>
      <LoteStockPageClient />
    </Suspense>
  );
}
