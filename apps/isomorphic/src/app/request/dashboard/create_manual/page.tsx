import { routes } from '@/config/routes';
import PageHeader from '@/app/shared/page-header';
import ImportButton from '@/app/shared/import-button';
import CreateInvoice from '@/app/shared/invoice/create-invoice';
import CreateRequest from './create-request';
import { metaObject } from '@/config/site.config';

export const metadata = {
  title: 'DDRISS | Ingresar Requisición',
};
  
const pageHeader = {
  title: 'DDRISS | Ingresar Requisición',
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
      name: 'Ingresar',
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
