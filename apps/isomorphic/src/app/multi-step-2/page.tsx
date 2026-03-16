import { metaObject } from '@/config/site.config';
import MultiStepFormTwo from '@/app/shared/multi-step/multi-step-2';
import { Suspense } from 'react'; // Agrega esta importación

export const metadata = {
  ...metaObject('Multi Step Two'),
};

export default function MultiStepFormPageTwo() {
  return (
    <Suspense fallback={<div>Cargando formulario...</div>}>
      <MultiStepFormTwo />
    </Suspense>
  );
}