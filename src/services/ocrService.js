import { createWorker } from 'tesseract.js';
import { MAX_OCR_PDF_PAGES } from '../utils/constants.js';
import {
  destroyPdfDocument,
  extractEmbeddedPdfText,
  loadPdfDocument,
  renderPdfPageToCanvas,
} from './pdfService.js';

let activeWorker = null;
let workerInitPromise = null;
let activeProgressHandler = null;

async function getOcrWorker(onProgress) {
  activeProgressHandler = onProgress;
  if (activeWorker) return activeWorker;
  if (workerInitPromise) return workerInitPromise;

  workerInitPromise = createWorker('eng', 1, {
    logger: (msg) => {
      if (typeof activeProgressHandler === 'function' && msg?.status) {
        activeProgressHandler({
          stage: msg.status,
          progress: Math.round((msg.progress || 0) * 100),
        });
      }
    },
  })
    .then((worker) => {
      activeWorker = worker;
      return worker;
    })
    .catch((err) => {
      activeWorker = null;
      const msg = err?.message || '';
      if (/fetch|network|failed/i.test(msg)) {
        throw new Error(
          'Unable to load Tesseract.js OCR language data. Check internet access on first OCR run so the browser can cache eng.traineddata.'
        );
      }
      throw err;
    })
    .finally(() => {
      workerInitPromise = null;
    });

  return workerInitPromise;
}

export async function terminateOcrWorker() {
  if (activeWorker) {
    try {
      await activeWorker.terminate();
    } catch {
      // Ignore cleanup errors
    }
    activeWorker = null;
  }
}

/**
 * Run OCR on a single image Blob/File or Canvas.
 * Never logs extracted text to console for privacy.
 */
async function recognizeImageSource(source, onProgress) {
  const worker = await getOcrWorker(onProgress);
  try {
    const result = await worker.recognize(source);
    return {
      text: (result?.data?.text || '').trim(),
      confidence: Math.round(result?.data?.confidence || 0),
    };
  } catch (err) {
    // Reset potentially broken worker so Retry starts cleanly without page reload
    await terminateOcrWorker();
    throw err;
  } finally {
    activeProgressHandler = null;
  }
}

/**
 * Generate a downscaled thumbnail data URL from an image Blob.
 */
export async function generateImageThumbnail(blob) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      try {
        const maxDim = 360;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.75));
      } catch {
        resolve(null);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

/**
 * Extract text from either an image (JPG/PNG) or PDF (embedded text + Tesseract fallback).
 * Reports real-time progress (0-100) and stage label without blocking UI.
 */
export async function extractDocumentText(blob, mimeType, fileName = '', onProgress = () => {}) {
  const isPdf =
    mimeType === 'application/pdf' || fileName.toLowerCase().endsWith('.pdf');

  if (!isPdf) {
    onProgress({ stage: 'Preparing image for OCR...', progress: 5 });
    const url = URL.createObjectURL(blob);
    try {
      const result = await recognizeImageSource(url, (info) => {
        onProgress({
          stage: info.stage === 'recognizing text' ? 'Recognizing text (OCR)...' : info.stage,
          progress: Math.max(8, info.progress),
        });
      });

      const isEmpty = result.text.replace(/\s+/g, '').length === 0;
      return {
        text: result.text,
        confidence: result.confidence,
        pageCount: 1,
        sourceMethod: 'Tesseract.js Image OCR',
        warning: isEmpty
          ? 'No readable text could be extracted. The image may be blurry, low-contrast, or blank.'
          : result.confidence > 0 && result.confidence < 45
          ? 'Low OCR confidence detected due to image quality. Please review and edit the extracted text.'
          : null,
      };
    } catch (err) {
      throw new Error(err?.message || 'Image OCR failed. Please retry or check image quality.');
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  // PDF Processing Path
  let pdfDoc = null;
  try {
    onProgress({ stage: 'Loading PDF structure...', progress: 8 });
    pdfDoc = await loadPdfDocument(blob);
    const totalPages = pdfDoc.numPages;

    onProgress({ stage: 'Checking embedded PDF text layer...', progress: 18 });
    const embedded = await extractEmbeddedPdfText(pdfDoc, MAX_OCR_PDF_PAGES);
    const alphaCount = (embedded.text.match(/[a-zA-Z0-9]/g) || []).length;

    if (alphaCount >= 40) {
      onProgress({ stage: 'Extracted selectable PDF text', progress: 100 });
      return {
        text: embedded.text,
        confidence: 96,
        pageCount: totalPages,
        sourceMethod: 'PDF.js Text Layer',
        warning:
          totalPages > MAX_OCR_PDF_PAGES
            ? `Extracted text from the first ${MAX_OCR_PDF_PAGES} of ${totalPages} pages.`
            : null,
      };
    }

    // Scanned PDF fallback: render pages & run Tesseract OCR page-by-page
    const pagesToOcr = Math.min(totalPages, MAX_OCR_PDF_PAGES);
    const pageTexts = [];
    let confSum = 0;

    for (let pageNum = 1; pageNum <= pagesToOcr; pageNum++) {
      const basePct = 20 + Math.round(((pageNum - 1) / pagesToOcr) * 75);
      onProgress({
        stage: `Rendering PDF page ${pageNum} of ${pagesToOcr} for OCR...`,
        progress: basePct,
      });

      const canvas = await renderPdfPageToCanvas(pdfDoc, pageNum, 1.8);
      const res = await recognizeImageSource(canvas, (info) => {
        const pageSlice = 75 / pagesToOcr;
        const pct = Math.round(basePct + ((info.progress || 0) / 100) * pageSlice);
        onProgress({
          stage: `OCR page ${pageNum} of ${pagesToOcr}: ${info.stage}`,
          progress: Math.min(98, pct),
        });
      });

      if (res.text) {
        pageTexts.push(`--- Page ${pageNum} ---\n${res.text}`);
      }
      confSum += res.confidence || 0;
      canvas.width = 0;
      canvas.height = 0;
    }

    const combined = pageTexts.join('\n\n').trim();
    const avgConf = pagesToOcr > 0 ? Math.round(confSum / pagesToOcr) : 0;
    onProgress({ stage: 'OCR completed', progress: 100 });

    return {
      text: combined,
      confidence: avgConf,
      pageCount: totalPages,
      sourceMethod: 'PDF.js + Tesseract.js Scanned PDF OCR',
      warning:
        combined.length === 0
          ? 'No readable text was detected across scanned PDF pages.'
          : totalPages > MAX_OCR_PDF_PAGES
          ? `Processed OCR for the first ${MAX_OCR_PDF_PAGES} of ${totalPages} pages to keep browser responsive.`
          : null,
    };
  } finally {
    await destroyPdfDocument(pdfDoc);
  }
}
