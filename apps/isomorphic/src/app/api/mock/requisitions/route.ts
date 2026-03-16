import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  // simulate small delay
  await new Promise((r) => setTimeout(r, 120));

  const requisitions = [
    { id: 1, requisition_number: 'REQ-2025-1007', branch: 'Bodega Central', progress: 82 },
    { id: 2, requisition_number: 'REQ-2025-1008', branch: 'Sucursal Norte', progress: 64 },
    { id: 3, requisition_number: 'REQ-2025-1009', branch: 'Sucursal Sur', progress: 45 },
    { id: 4, requisition_number: 'REQ-2025-1010', branch: 'Bodega Este', progress: 28 },
    { id: 5, requisition_number: 'REQ-2025-1011', branch: 'Bodega Oeste', progress: 12 },
    { id: 6, requisition_number: 'REQ-2025-1012', branch: 'Sucursal Central', progress: 97 },
  ];

  const payload = {
    success: true,
    message: 'Lista de requisiciones (mock)',
    data: {
      requisitions,
      generated_at: new Date().toISOString(),
    },
    errors: [],
  };

  return NextResponse.json(payload);
}
