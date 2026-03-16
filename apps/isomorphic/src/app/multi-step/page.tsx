import MultiStepFormOne from '@/app/shared/multi-step/multi-step-1';
import { metaObject } from '@/config/site.config';
import { Suspense } from 'react'; // Agrega esta importación

export const metadata = {
  ...metaObject('Multi Step'),
};

export default function MultiStepFormPage() {
  return (
    <Suspense fallback={<div>Cargando formulario...</div>}>
      <MultiStepFormOne />
    </Suspense>
  );
}