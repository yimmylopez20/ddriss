'use client';

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { Table as ReactTableType } from '@tanstack/react-table';
import type { RequestItem } from '@/services/requestService';
import { createLetterheadBand } from '@/pdf/header/letterHead';

function fmtDateEs(input?: string | Date | null) {
  if (!input) return '—';
  const d =
    typeof input === 'string'
      ? (/^\d{4}-\d{2}-\d{2}$/.test(input)
          ? new Date(Number(input.slice(0, 4)), Number(input.slice(5, 7)) - 1, Number(input.slice(8, 10)))
          : new Date(input))
      : input;
  if (!d || isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
}
function statusColor(s: string): { fill: [number, number, number]; text: [number, number, number] } {
  const val = String(s || '').toLowerCase();
  if (val.includes('autoriz') || val.includes('complet') || val.includes('recoger'))
    return { fill: [234, 245, 236], text: [18, 94, 54] };
  if (val.includes('enviada'))
    return { fill: [236, 242, 255], text: [18, 55, 140] };
  if (val.includes('cancel'))
    return { fill: [252, 235, 235], text: [155, 30, 30] };
  return { fill: [255, 255, 255], text: [36, 36, 36] };
}

type DrawPanelArgs = {
  doc: jsPDF;
  x: number;
  y: number;
  items: Array<[string, string]>;
  maxW: number;
  cols?: number;
};
function drawFiltersPanelGrid({ doc, x, y, items, maxW, cols = 3 }: DrawPanelArgs) {
  const padX = 14, padY = 10, r = 10, gapCol = 24, rowGap = 8;
  const colW = (maxW - padX * 2 - gapCol * (cols - 1)) / cols;
  const rows = Math.ceil(items.length / cols);
  const lineH = 14;
  const contentH = rows * lineH + (rows - 1) * rowGap;
  const boxH = contentH + padY * 2;

  doc.setFillColor(247, 249, 252);
  doc.setDrawColor(222, 227, 235);
  doc.roundedRect(x, y, maxW, boxH, r, r, 'FD');

  doc.setFontSize(11);
  let ty = y + padY + 11;

  for (let rIdx = 0; rIdx < rows; rIdx++) {
    for (let cIdx = 0; cIdx < cols; cIdx++) {
      const i = rIdx + cIdx * rows;
      if (i >= items.length) continue;
      const [k, v] = items[i];
      const cx = x + padX + cIdx * (colW + gapCol);

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(55);
      doc.text(`${k}:`, cx, ty);

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(80);
      const labelW = doc.getTextWidth(`${k}: `);
      doc.text(v || '—', cx + labelW, ty, { maxWidth: colW - labelW });
    }
    ty += lineH + (rIdx < rows - 1 ? rowGap : 0);
  }

  return y + boxH;
}
function estimatePanelHeight(itemsCount: number, cols = 3) {
  const padY = 10, rowGap = 8, lineH = 14;
  const rows = Math.ceil(itemsCount / cols);
  const contentH = rows * lineH + (rows - 1) * rowGap;
  const boxH = contentH + padY * 2;
  return boxH;
}

export async function generateAdminRequestsPdf(
  table: ReactTableType<RequestItem>,
  {
    leftLogo = '/ddriss/MSPAS2.png',
    rightLogo,
    viewId = 'generales',
    statusLabel = 'Todos',
    dateField = 'issue',
    startDate,
    endDate,
    senderLabel,
    receiverLabel,
  }: {
    leftLogo?: string;
    rightLogo?: string;
    viewId?: 'generales' | 'recibidas';
    statusLabel?: string;
    dateField?: 'issue' | 'receipt' | 'delivery';
    startDate?: string;
    endDate?: string;
    senderLabel?: string;
    receiverLabel?: string;
  } = {}
) {
  const rows = table.getFilteredRowModel().rows;

  const doc = new jsPDF({ unit: 'pt', format: 'a4', orientation: 'landscape' });
  const marginX = 48;
  const marginY = 28;
  const pageW = doc.internal.pageSize.getWidth();

  const band = await createLetterheadBand({
    leftLogoSrc: leftLogo,
    rightLogoSrc: rightLogo,
    title: 'Dirección Departamental de Redes Integradas de Servicios de Salud, Quetzaltenango',
    subtitle: 'Reporte de solicitudes (Administración)',
    showDate: true,
    footerLeft: 'DDRISS Quetzaltenango • Unidad de Bodegas',
    footerRight: 'Generado automáticamente',
    palette: { band: [13, 55, 116], bandText: [255, 255, 255], divider: [210, 214, 224] },
    bandHeight: 112,
    logoHFactor: 0.85,
    contentPadLeft: 120,
    contentGap: 36,
    titleFontSize: 22,
    metaFontSize: 12,
    lineGap: 8,
    titleMinLines: 2,
  });

  const rangoLabel = startDate || endDate ? `${startDate ?? '—'} a ${endDate ?? '—'}` : 'Sin rango';
  const dateFieldLabel = dateField === 'issue' ? 'Emisión' : dateField === 'receipt' ? 'Recepción' : 'Entrega';

  const effSender = viewId === 'recibidas' ? 'Bodega Central' : (senderLabel ?? '—');
  const effReceiver = receiverLabel ?? '—';

  const filterItems: Array<[string, string]> = [
    ['Estado', statusLabel],
    ['Campo de fecha', dateFieldLabel],
    ['Rango', rangoLabel],
    ['Emisora', effSender],
    ['Receptora', effReceiver],
  ];

    const bandHeight = 112;       // alto de la banda
    const dividerGap = 10;        // separación banda ↔ filtros
    const gapAfterPanel = 20;     // << NUEVO: separación filtros ↔ tabla
    const panelH = estimatePanelHeight(filterItems.length, 3);
    const headerBlockH = bandHeight + dividerGap + panelH + gapAfterPanel;


  const body = rows.map((r) => {
    const o = r.original;
    return [
      o.requisition_no ?? '—',
      fmtDateEs(o.issue_date || null),
      fmtDateEs(o.receipt_date || null),
      fmtDateEs(o.delivery_date || null),
      o.branch_sender?.branch_name ?? '—',
      o.branch_receiver?.branch_name ?? '—',
      o.status ?? '—',
      String(o.request_details?.length ?? 0),
    ];
  });

  const usableW = pageW - marginX * 2;
  const w = { no: 0.16, emis: 0.10, recep: 0.10, entr: 0.10, emisora: 0.18, receptora: 0.18, est: 0.10, items: 0.08 };

  autoTable(doc, {
    margin: { left: marginX, right: marginX, top: headerBlockH, bottom: marginY + 24 },
    startY: headerBlockH,
    head: [['No. Requisición', 'Emisión', 'Recepción', 'Entrega', 'Emisora', 'Receptora', 'Estado', 'Ítems']],
    body,
    styles: {
      font: 'helvetica',
      fontSize: 10,
      cellPadding: { top: 5, right: 6, bottom: 5, left: 6 },
      lineColor: [226, 230, 236],
      lineWidth: 0.4,
      overflow: 'linebreak',
      valign: 'middle',
      textColor: [36, 36, 36],
    },
    headStyles: {
      fillColor: [13, 55, 116],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'left',
      cellPadding: { top: 9, right: 6, bottom: 9, left: 6 },
    },
    alternateRowStyles: { fillColor: [248, 250, 253] },
    columnStyles: {
      0: { cellWidth: usableW * w.no, halign: 'left' },
      1: { cellWidth: usableW * w.emis, halign: 'left' },
      2: { cellWidth: usableW * w.recep, halign: 'left' },
      3: { cellWidth: usableW * w.entr, halign: 'left' },
      4: { cellWidth: usableW * w.emisora, halign: 'left' },
      5: { cellWidth: usableW * w.receptora, halign: 'left' },
      6: { cellWidth: usableW * w.est, halign: 'center' },
      7: { cellWidth: usableW * w.items, halign: 'right', font: 'courier' },
    },
    didParseCell: (hook) => {
      if (hook.section === 'body' && hook.column.index === 6) {
        const val = String(hook.cell.raw ?? '').trim();
        const c = statusColor(val);
        hook.cell.styles.fillColor = c.fill;
        hook.cell.styles.textColor = c.text;
        hook.cell.styles.fontStyle = 'bold';
      }
    },
    didDrawPage: () => {
      const y0 = band.drawHeader(doc, marginX, marginY);
      drawFiltersPanelGrid({
        doc,
        x: marginX,
        y: y0 + dividerGap,
        items: filterItems,
        maxW: pageW - marginX * 2,
        cols: 3,
      });
      band.drawFooter(doc, marginX, marginY);
    },
    theme: 'grid',
  });

  doc.setProperties({
    title: 'reporte-solicitudes-admin',
    subject: 'Reporte de solicitudes (Administración)',
    creator: 'DDRISS Quetzaltenango',
  });
  doc.save('reporte-solicitudes-admin.pdf');
}
