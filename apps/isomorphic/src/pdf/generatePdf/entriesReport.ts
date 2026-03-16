'use client';

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { Table as ReactTableType } from '@tanstack/react-table';
import type { Entry } from '@/services/entryService';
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
function statusText(s: unknown) {
  const v = s === 1 || s === true || String(s) === '1';
  return v ? 'Activo' : 'Anulado';
}

type FilterItem = [label: string, value: string];
function drawFiltersPanelGrid(doc: jsPDF, x: number, y: number, items: FilterItem[], maxW: number, opts: { cols?: number } = {}) {
  const cols = Math.max(1, Math.min(4, opts.cols ?? 2));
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
      doc.setFont('helvetica', 'bold'); doc.setTextColor(55); doc.text(`${k}:`, cx, ty);
      doc.setFont('helvetica', 'normal'); doc.setTextColor(80);
      const labelW = doc.getTextWidth(`${k}: `);
      doc.text(v, cx + labelW, ty, { maxWidth: colW - labelW });
    }
    ty += lineH + (rIdx < rows - 1 ? rowGap : 0);
  }
  return y + boxH;
}

export async function generateEntriesPdf(
  table: ReactTableType<Entry>,
  {
    leftLogo = '/ddriss/MSPAS2.png',
    rightLogo,
  }: { leftLogo?: string; rightLogo?: string } = {}
) {
  const rows = table.getFilteredRowModel().rows;

  const statusVal = String(table.getColumn('status')?.getFilterValue() ?? '');
  const branchIdVal = String(table.getColumn('branch_id')?.getFilterValue() ?? '');
  const branchTypeIdVal = String(table.getColumn('branch_type_id')?.getFilterValue() ?? '');
  const dateRange = table.getColumn('entry_date')?.getFilterValue() as { start?: string; end?: string } | undefined;

  const statusLabel = statusVal === '' ? 'Todos' : statusVal === '1' ? 'Activo' : 'Anulado';
  const rangoLabel = dateRange?.start || dateRange?.end ? `${dateRange?.start ?? '—'} a ${dateRange?.end ?? '—'}` : 'Sin rango';
  const branchLabel = branchIdVal || 'Todas';
  const branchTypeLabel = branchTypeIdVal || 'Todos';

  const doc = new jsPDF({ unit: 'pt', format: 'a4', orientation: 'landscape' });
  const marginX = 48;
  const marginY = 28;
  const pageW = doc.internal.pageSize.getWidth();

  const band = await createLetterheadBand({
    leftLogoSrc: leftLogo,
    rightLogoSrc: rightLogo,
    title: 'Dirección Departamental de Redes Integradas de Servicios de Salud, Quetzaltenango',
    subtitle: 'Reporte de entradas',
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

  const startY = band.drawHeader(doc, marginX, marginY);

  const filtersEndY = drawFiltersPanelGrid(
    doc,
    marginX,
    startY + 8,
    [
      ['Estado', statusLabel],
      ['Tipo sede', branchTypeLabel],
      ['Sede', branchLabel],
      ['Rango', rangoLabel],
    ],
    pageW - marginX * 2,
    { cols: 2 }
  );

  const body = rows.map((r) => {
    const o = r.original;
    return [
      `#${o.entry_id}`,
      fmtDateEs(o.entry_date || null),
      o.reference_document || '—',
      o.branch?.branch_name ?? '—',
      (Number(o.total ?? 0)).toLocaleString('es-GT', { style: 'currency', currency: 'GTQ' }),
      statusText(o.status),
      String(o.entry_details?.length ?? 0),
    ];
  });

  const usableW = pageW - marginX * 2;
  const w = { no: 0.1, fecha: 0.1, doc: 0.18, sede: 0.33, total: 0.12, est: 0.1, it: 0.07 };

  autoTable(doc, {
    startY: filtersEndY + 12,
    margin: { left: marginX, right: marginX },
    head: [['No. Entrada', 'Fecha', 'Documento Ref.', 'Sede', 'Total (Q)', 'Estado', 'Ítems']],
    body,
    styles: { font: 'helvetica', fontSize: 10.5, cellPadding: { top: 5, right: 6, bottom: 5, left: 6 }, lineColor: [226, 230, 236], lineWidth: 0.4, overflow: 'linebreak', valign: 'middle', textColor: [36, 36, 36] },
    headStyles: { fillColor: [13, 55, 116], textColor: [255, 255, 255], fontStyle: 'bold', halign: 'left', cellPadding: { top: 9, right: 6, bottom: 9, left: 6 } },
    alternateRowStyles: { fillColor: [248, 250, 253] },
    columnStyles: {
      0: { cellWidth: usableW * w.no, halign: 'left' },
      1: { cellWidth: usableW * w.fecha, halign: 'left' },
      2: { cellWidth: usableW * w.doc, halign: 'left' },
      3: { cellWidth: usableW * w.sede, halign: 'left' },
      4: { cellWidth: usableW * w.total, halign: 'right', font: 'courier' },
      5: { cellWidth: usableW * w.est, halign: 'left' },
      6: { cellWidth: usableW * w.it, halign: 'right', font: 'courier' },
    },
    didParseCell: (hook) => {
      if (hook.section === 'body' && hook.column.index === 5) {
        const ok = String(hook.cell.raw ?? '').toLowerCase() === 'activo';
        hook.cell.styles.fillColor = ok ? [234, 245, 236] : [252, 235, 235];
        hook.cell.styles.textColor = ok ? [18, 94, 54] : [155, 30, 30];
        hook.cell.styles.fontStyle = 'bold';
      }
    },
    didDrawPage: () => {
      const y0 = band.drawHeader(doc, marginX, marginY);
      drawFiltersPanelGrid(
        doc,
        marginX,
        y0 + 8,
        [
          ['Estado', statusLabel],
          ['Tipo sede', branchTypeLabel],
          ['Sede', branchLabel],
          ['Rango', rangoLabel],
        ],
        pageW - marginX * 2,
        { cols: 2 }
      );
      band.drawFooter(doc, marginX, marginY);
    },
    theme: 'grid',
  });

  doc.setProperties({ title: 'reporte-entradas', subject: 'Reporte de entradas', creator: 'DDRISS Quetzaltenango' });
  doc.save('reporte-entradas.pdf');
}
