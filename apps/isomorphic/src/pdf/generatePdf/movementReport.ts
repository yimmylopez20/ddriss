'use client';

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { Table as ReactTableType } from '@tanstack/react-table';
import type { MovementItem } from '@/services/movementService';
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

function statusChipColors(active?: number | boolean | null) {
  const ok = active === 1 || active === true || String(active) === '1';
  return ok
    ? { fill: [234, 245, 236] as [number, number, number], text: [18, 94, 54] as [number, number, number] }
    : { fill: [252, 235, 235] as [number, number, number], text: [155, 30, 30] as [number, number, number] };
}

type FilterItem = [label: string, value: string];

function drawFiltersPanel(
  doc: jsPDF,
  x: number,
  y: number,
  items: FilterItem[],
  maxW: number,
  cols = 3
) {
  const padX = 14, padY = 10, r = 10, gapCol = 26, rowGap = 8;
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
      doc.setFont('helvetica', 'bold'); doc.setTextColor(55);
      doc.text(`${k}:`, cx, ty);
      doc.setFont('helvetica', 'normal'); doc.setTextColor(80);
      const labelW = doc.getTextWidth(`${k}: `);
      doc.text(v, cx + labelW, ty, { maxWidth: colW - labelW });
    }
    ty += lineH + (rIdx < rows - 1 ? rowGap : 0);
  }
  return { endY: y + boxH, boxH };
}

export type MovementReportOpts = {
  leftLogo?: string;
  rightLogo?: string;

  statusLabel?: string;
  typeLabel?: string;
  directionLabel?: string;
  supplyLabel?: string;
  branchTypeLabel?: string;
  branchLabel?: string;

  startDate?: string;
  endDate?: string;

  showBranchType?: boolean;
  showBranch?: boolean;

  title?: string;
  subtitle?: string;
};

export async function generateMovementsPdf(
  table: ReactTableType<MovementItem>,
  {
    leftLogo = '/ddriss/MSPAS2.png',
    rightLogo,
    statusLabel = 'Todos',
    typeLabel = 'Todos',
    directionLabel = 'Todos',
    supplyLabel = 'Todos',
    branchTypeLabel = 'Todos',
    branchLabel = 'Todos',
    startDate,
    endDate,
    showBranchType = true,
    showBranch = true,
    title = 'Dirección Departamental de Redes Integradas de Servicios de Salud, Quetzaltenango',
    subtitle = 'Reporte de movimientos',
  }: MovementReportOpts = {}
) {
  const rows = table.getFilteredRowModel().rows;

  const doc = new jsPDF({ unit: 'pt', format: 'a4', orientation: 'landscape' });
  const marginX = 48;
  const marginY = 28;
  const pageW = doc.internal.pageSize.getWidth();

  const band = await createLetterheadBand({
    leftLogoSrc: leftLogo,
    rightLogoSrc: rightLogo,
    title,
    subtitle,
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

  const bandHeight = 112;
  const dividerGap = 10;
  const gapAfterPanel = 20;

  const filterItems: FilterItem[] = [
    ['Estado', statusLabel],
    ['Tipo mov.', typeLabel],
    ['Dirección', directionLabel],
    ...(showBranchType ? ([['Tipo de sede', branchTypeLabel]] as FilterItem[]) : []),
    ...(showBranch ? ([['Sede', branchLabel]] as FilterItem[]) : []),
    ['Insumo', supplyLabel],
    ['Rango', startDate || endDate ? `${startDate ?? '—'} a ${endDate ?? '—'}` : 'Sin rango'],
  ];

  const cols = 3;
  const headerTopY = band.drawHeader(doc, marginX, marginY);
  const { boxH } = drawFiltersPanel(doc, marginX, headerTopY + 8, filterItems, pageW - marginX * 2, cols);

  const body = rows.map((r) => {
    const o = r.original as any;
    const movementNo = String(o.movement_id ?? o.movement_no ?? '—');
    const fecha = fmtDateEs(o.movement_date || null);
    const tipo = o.movement_type?.movement_type ?? o.movement_type ?? '—';
    const dir = o.direction ?? o.movement_direction ?? '—';
    const sede = o.branch?.branch_name ?? o.branch_name ?? '—';
    const supplyCode = o.supply?.supply_code ?? o.supply_code ?? '';
    const supplyName = o.supply?.supply_name ?? o.supply_name ?? '';
    const insumo = supplyCode && supplyName ? `${supplyCode} • ${supplyName}` : (supplyCode || supplyName || '—');

    const qtyNum = Number(o.quantity ?? o.qty ?? 0);
    const qtyInt = Number.isFinite(qtyNum) ? Math.trunc(qtyNum) : 0;
    const qtyTxt = new Intl.NumberFormat('es-GT', { maximumFractionDigits: 0 }).format(qtyInt);

    const active = o.status as number | boolean | null | undefined;

    return [
      movementNo,
      fecha,
      tipo,
      dir,
      sede,
      insumo,
      qtyTxt,
      active === 1 || active === true ? 'Activo' : 'Inactivo',
      active,
    ];
  });

  const pageUsableW = pageW - marginX * 2;
  const w = {
    no: 0.10,
    fecha: 0.10,
    tipo: 0.15,
    dir: 0.10,
    sede: 0.17,
    insumo: 0.26,
    cant: 0.06,
    est: 0.07,
  };

  autoTable(doc, {
    margin: { left: marginX, right: marginX, top: bandHeight + dividerGap + boxH + gapAfterPanel, bottom: marginY + 24 },
    head: [['No.', 'Fecha', 'Tipo', 'Dirección', 'Sede', 'Insumo', 'Cant.', 'Estado']],
    body,
    styles: {
      font: 'helvetica',
      fontSize: 10.5,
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
      0: { cellWidth: pageUsableW * w.no, halign: 'left' },
      1: { cellWidth: pageUsableW * w.fecha, halign: 'left' },
      2: { cellWidth: pageUsableW * w.tipo, halign: 'left' },
      3: { cellWidth: pageUsableW * w.dir, halign: 'left' },
      4: { cellWidth: pageUsableW * w.sede, halign: 'left' },
      5: { cellWidth: pageUsableW * w.insumo, halign: 'left' },
      6: { cellWidth: pageUsableW * w.cant, halign: 'right', font: 'courier' },
      7: { cellWidth: pageUsableW * w.est, halign: 'center' },
    },
    didParseCell: (hook) => {
      if (hook.section === 'body' && hook.column.index === 7) {
        const rawActive = (hook.row.raw as any[])[8];
        const c = statusChipColors(rawActive as any);
        hook.cell.styles.fillColor = c.fill;
        hook.cell.styles.textColor = c.text;
        hook.cell.styles.fontStyle = 'bold';
      }
    },
    didDrawPage: () => {
      const y0 = band.drawHeader(doc, marginX, marginY);
      drawFiltersPanel(doc, marginX, y0 + 8, filterItems, pageW - marginX * 2, cols);
      band.drawFooter(doc, marginX, marginY);
    },
    theme: 'grid',
  });

  doc.setProperties({
    title: 'reporte-movimientos',
    subject: 'Reporte de movimientos',
    creator: 'DDRISS Quetzaltenango',
  });

  doc.save('reporte-movimientos.pdf');
}
