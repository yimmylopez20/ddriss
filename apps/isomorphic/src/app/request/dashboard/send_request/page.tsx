import { routes } from '@/config/routes';
import PageHeader from '@/app/shared/page-header';
import ImportButton from '@/app/shared/import-button';
import CreateInvoice from '@/app/shared/invoice/create-invoice';
import CreateRequest from './send-request';
import { metaObject } from '@/config/site.config';

export const metadata = {
  title: 'DDRISS | Enviar solicitud a bodega central',
};

const pageHeader = {
  title: 'DDRISS | Enviar solicitud a bodega central',
  breadcrumb: [
    {
      href: routes.eCommerce.dashboard,
      name: 'Inicio',
    },
    {
      href: routes.invoice.home,
      name: 'Requisición',
    },
    {
      name: 'Enviar',
    },
  ],
};

export default function InvoiceCreatePage() {
  return (
    <>
      <PageHeader title={pageHeader.title} breadcrumb={pageHeader.breadcrumb}>

      </PageHeader>

      <CreateRequest />
    </>
  );
}
