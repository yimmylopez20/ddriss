import { NextResponse } from 'next/server';

// Mock endpoint that returns income/outgoing timeseries for a supply.
// Accepts query params: supply_id (number), view ('Daily'|'Monthly')
export async function GET(request: Request) {
  await new Promise((r) => setTimeout(r, 120));

  const url = new URL(request.url);
  const supplyId = Number(url.searchParams.get('supply_id') ?? '1') || 1;
  const view = (url.searchParams.get('view') || 'Monthly') as string;

  const monthNames = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];

  const supplies = {
    1: 'Guantes de látex',
    2: 'Mascarillas N95',
    3: 'Jeringas 5ml',
    4: 'Alcohol en gel 500ml',
    5: 'Gasas estériles',
    6: 'Venda elástica',
  } as Record<number, string>;

  // Build a monthly series: return last 12 months with month number and entrada/salida
  const makeMonthly = () => {
    const now = new Date();
    const res: any[] = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const month = d.getMonth() + 1;
      // deterministic numbers based on supplyId and month
      const entrada = Math.max(0, Math.round((supplyId * (13 - i)) * 2.3 + (i % 3) * 5));
      const salida = Math.max(0, Math.round((supplyId * (i + 1)) * 1.7 + ((i + 1) % 4) * 3));
      res.push({ month, entrada, salida });
    }
    return res;
  };

  const series = makeMonthly();

  const payload = {
    success: true,
    message: 'Averages mock for supply',
    data: {
      supply_id: supplyId,
      supply_name: supplies[supplyId] ?? `Insumo ${supplyId}`,
      series,
    },
    errors: [],
  };

  return NextResponse.json(payload);
}
