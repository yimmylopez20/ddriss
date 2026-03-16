import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  // simulate small delay
  await new Promise((r) => setTimeout(r, 150));

  const payload = {
    success: true,
    message: 'Reporte de solicitudes generado',
    data: {
      summary: {
        enviadas: 20,
        autorizadas: 20,
        lista_para_entregar: 50,
        completadas: 10,
        total: 100,
      },
      chart: [
        { name: 'Enviadas', value: 20 },
        { name: 'Autorizadas', value: 20 },
        { name: 'Lista para entregar', value: 50 },
        { name: 'Completadas', value: 10 },
      ],
      visitors: 10587,
    },
    errors: [],
  };

  return NextResponse.json(payload);
}
