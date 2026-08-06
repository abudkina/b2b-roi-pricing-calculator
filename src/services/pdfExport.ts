import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { logger } from '../utils/logger';
import { saveReportBlob } from '../utils/storage';

export interface PdfExportOptions {
  element: HTMLElement;
  fileName?: string;
  logoDataUrl?: string | null;
}

/**
 * Генерация PDF через html2canvas + jsPDF.
 * Для тяжёлых изображений пробуем OffscreenCanvas.
 */
export async function exportReportToPdf(options: PdfExportOptions): Promise<Blob> {
  const { element, fileName = 'otchet-roi.pdf', logoDataUrl } = options;

  try {
    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#F7F3EB',
      logging: false,
      onclone: (doc) => {
        const clone = doc.getElementById(element.id);
        if (clone) {
          clone.classList.add('pdf-экспорт');
        }
        if (logoDataUrl) {
          const logo = doc.querySelector('.отчёт__лого');
          if (logo) {
            logo.innerHTML = `<img src="${logoDataUrl}" alt="" width="36" height="36" />`;
          }
        }
      },
    });

    const processed = await processCanvas(canvas);
    const imgData = processed.toDataURL('image/png');
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 10;
    const usableWidth = pageWidth - margin * 2;
    const imgHeight = (processed.height * usableWidth) / processed.width;

    let heightLeft = imgHeight;
    let position = margin;

    pdf.addImage(imgData, 'PNG', margin, position, usableWidth, imgHeight);
    heightLeft -= pageHeight - margin * 2;

    while (heightLeft > 0) {
      position = margin - (imgHeight - heightLeft);
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', margin, position, usableWidth, imgHeight);
      heightLeft -= pageHeight - margin * 2;
    }

    const blob = pdf.output('blob');
    try {
      await saveReportBlob(`отчёт-${Date.now()}`, blob);
    } catch {
      // IndexedDB опционален
    }

    pdf.save(fileName);
    return blob;
  } catch (error) {
    logger.error('Ошибка генерации PDF', error);
    throw new Error('Не удалось сформировать PDF. Попробуйте ещё раз.');
  }
}

async function processCanvas(canvas: HTMLCanvasElement): Promise<HTMLCanvasElement> {
  // OffscreenCanvas для постобработки, если доступен
  if (typeof OffscreenCanvas !== 'undefined') {
    try {
      const off = new OffscreenCanvas(canvas.width, canvas.height);
      const ctx = off.getContext('2d');
      if (ctx) {
        ctx.drawImage(canvas, 0, 0);
        const bitmap = off.transferToImageBitmap();
        const out = document.createElement('canvas');
        out.width = canvas.width;
        out.height = canvas.height;
        const outCtx = out.getContext('2d');
        if (outCtx) {
          outCtx.drawImage(bitmap, 0, 0);
          bitmap.close();
          return out;
        }
      }
    } catch (error) {
      logger.debug('OffscreenCanvas недоступен, используем исходный canvas', error);
    }
  }
  return canvas;
}
