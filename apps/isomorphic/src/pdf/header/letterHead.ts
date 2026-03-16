'use client';

import jsPDF from 'jspdf';

export type LetterheadBandConfig = {
  leftLogoSrc?: string;
  rightLogoSrc?: string;
  title?: string;
  subtitle?: string;          
  showDate?: boolean;      
  footerLeft?: string;
  footerRight?: string;
  palette?: Partial<{
    band: [number, number, number];     
    bandText: [number, number, number];
    divider: [number, number, number];
  }>;
  bandHeight?: number;
  contentPadLeft?: number;    
  contentGap?: number;        

  titleFontSize?: number;
  metaFontSize?: number;     
  lineGap?: number;
  logoHFactor?: number;      
  titleMinLines?: number;     
};

export type LetterheadBand = {
  drawHeader: (doc: jsPDF, marginX: number, marginY: number) => number;
  drawFooter: (doc: jsPDF, marginX: number, marginY: number) => void;
};

type LoadedImg = { dataUrl: string; w: number; h: number; type: 'PNG' | 'JPEG' };

async function fetchToDataUrl(url: string) {
  const res = await fetch(url, { cache: 'reload' });
  if (!res.ok) throw new Error('image fetch failed');
  const blob = await res.blob();
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}
async function loadImage(src?: string): Promise<LoadedImg | undefined> {
  if (!src) return undefined;
  const dataUrl = src.startsWith('data:image') ? src : await fetchToDataUrl(src);
  const img = new Image();
  await new Promise<void>((resolve) => {
    img.onload = () => resolve();
    img.onerror = () => resolve();
    img.src = dataUrl;
  });
  if (!img.naturalWidth || !img.naturalHeight) return undefined;
  const type: 'PNG' | 'JPEG' = /jpe?g/i.test(dataUrl) ? 'JPEG' : 'PNG';
  return { dataUrl, w: img.naturalWidth, h: img.naturalHeight, type };
}
function fmtDate(d = new Date()) {
  return d.toLocaleDateString('es-GT', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export async function createLetterheadBand(cfg: LetterheadBandConfig): Promise<LetterheadBand> {
  const {
    leftLogoSrc,
    rightLogoSrc,
    title = 'Entidad',
    subtitle = '',
    showDate = true,
    footerLeft = 'DDRISS Quetzaltenango',
    footerRight = 'Generado por el sistema',
    palette,
    bandHeight = 112,
    contentPadLeft = 120,
    contentGap = 36,

    titleFontSize = 22,
    metaFontSize = 12,
    lineGap = 8,
    logoHFactor = 0.85,       
    titleMinLines = 2,
  } = cfg;

  const leftLogo = await loadImage(leftLogoSrc);
  const rightLogo = await loadImage(rightLogoSrc);

  const band: [number, number, number] = palette?.band ?? [13, 55, 116];
  const bandText: [number, number, number] = palette?.bandText ?? [255, 255, 255];
  const divider: [number, number, number] = palette?.divider ?? [210, 214, 224];

  const drawHeader = (doc: jsPDF, marginX: number) => {
    const pageW = doc.internal.pageSize.getWidth();

    doc.setFillColor(...band);
    doc.rect(0, 0, pageW, bandHeight, 'F');

    const maxLogoH = bandHeight * Math.min(0.90, Math.max(0.45, logoHFactor));
    let leftLogoBoxW = 0;
    if (leftLogo) {
      const scale = maxLogoH / leftLogo.h;
      const w = leftLogo.w * scale;
      const h = leftLogo.h * scale;
      leftLogoBoxW = w;
      doc.addImage(leftLogo.dataUrl, leftLogo.type, marginX + 10, (bandHeight - h) / 2, w, h, undefined, 'FAST');
    }
    let rightLogoBoxW = 0;
    if (rightLogo) {
      const scale = maxLogoH / rightLogo.h;
      const w = rightLogo.w * scale;
      const h = rightLogo.h * scale;
      rightLogoBoxW = w;
      doc.addImage(rightLogo.dataUrl, rightLogo.type, pageW - marginX - w, (bandHeight - h) / 2, w, h, undefined, 'FAST');
    }

    const leftLimit  = marginX + leftLogoBoxW + contentGap + contentPadLeft;
    const rightLimit = pageW - marginX - rightLogoBoxW - contentGap;
    const textMaxWidth0 = Math.max(200, rightLimit - leftLimit);
    const centerX = leftLimit + textMaxWidth0 / 2;

    doc.setTextColor(...bandText);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(titleFontSize);
    let titleLines: string[] = doc.splitTextToSize(title, textMaxWidth0) as string[];
    if (titleLines.length < titleMinLines) {
      const fullW = doc.getTextWidth(title);
      const targetW = Math.min(textMaxWidth0, Math.max(180, fullW / titleMinLines));
      titleLines = doc.splitTextToSize(title, targetW) as string[];
    }

    const metaPieces = [subtitle];
    if (showDate) metaPieces.push(`Fecha: ${fmtDate()}`);
    let meta = metaPieces.filter(Boolean).join(' • ');

    let mf = metaFontSize;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(mf);
    while (doc.getTextWidth(meta) > textMaxWidth0 && mf > 10) {
      mf -= 0.5;
      doc.setFontSize(mf);
    }

    const hTitle = 18, hMeta = 14;
    const totalH = titleLines.length * hTitle + (meta ? (lineGap + hMeta) : 0);
    let y = (bandHeight - totalH) / 2 + hTitle - 2;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(titleFontSize);
    titleLines.forEach((ln) => {
      doc.text(String(ln), centerX, y, { align: 'center' });
      y += hTitle;
    });

    if (meta) {
      y += lineGap;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(mf);
      doc.text(meta, centerX, y, { align: 'center' });
    }

    doc.setDrawColor(...divider);
    doc.line(marginX, bandHeight + 8, pageW - marginX, bandHeight + 8);

    return bandHeight + 18;
  };

  const drawFooter = (doc: jsPDF, marginX: number, marginY: number) => {
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    doc.setDrawColor(220);
    doc.line(marginX, pageH - marginY - 20, pageW - marginX, pageH - marginY - 20);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(90);
    doc.text(footerLeft, marginX, pageH - marginY - 6);
    const pageNo = `Página ${doc.getCurrentPageInfo?.().pageNumber ?? doc.getNumberOfPages()}`;
    doc.text(`${footerRight} • ${pageNo}`, pageW - marginX, pageH - marginY - 6, { align: 'right' });
  };

  return { drawHeader, drawFooter };
}
