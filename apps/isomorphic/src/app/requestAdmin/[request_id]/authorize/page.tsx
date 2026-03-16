import { routes } from '@/config/routes';
import PageHeader from '@/app/shared/page-header';
import ImportButton from '@/app/shared/import-button';
import CreateInvoice from '@/app/shared/invoice/create-invoice';
import AuthorizeRequest from '../authorize';
import { metaObject } from '@/config/site.config';

export const metadata = {
  title: 'DDRISS | Autorizar Requisición'
};

const pageHeader = {
  title: 'Autorizar Requisición',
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
      name: 'Autorizar',
    },
  ],
};

export default async function InvoiceCreatePage({ params }: { params: Promise<{ request_id: string }> }) {
  const resolvedParams = await params;
  const request_id = resolvedParams.request_id;

  return (
    <>
      <PageHeader title={pageHeader.title} breadcrumb={pageHeader.breadcrumb} />
      <AuthorizeRequest id={request_id} />
    </>
  );
}