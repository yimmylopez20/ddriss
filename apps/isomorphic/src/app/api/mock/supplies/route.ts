import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  await new Promise((r) => setTimeout(r, 120));

  const supplies = [
    { name: 'Guantes de látex', quantity: 420 },
    { name: 'Mascarillas N95', quantity: 365 },
    { name: 'Jeringas 5ml', quantity: 312 },
    { name: 'Alcohol en gel 500ml', quantity: 288 },
    { name: 'Gasas estériles', quantity: 240 },
    { name: 'Venda elástica', quantity: 190 },
  ];

  const payload = {
    success: true,
    message: 'Top 6 insumos más solicitados (mock)',
    data: {
      supplies,
      // optional meta
      month: new Date().getMonth() + 1,
      year: new Date().getFullYear(),
    },
    errors: [],
  };

  return NextResponse.json(payload);
}
