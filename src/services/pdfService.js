import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

/**
 * Safely release a PDFDocumentProxy and its underlying PDFDocumentLoadingTask/worker.
 * In pdfjs-dist v6+, destroy() lives on PDFDocumentLoadingTask (pdfDoc.loadingTask),
 * while PDFDocumentProxy exposes cleanup() and loadingTask.
 * Never throws so cleanup can never mask processing errors.
 */
export async function destroyPdfDocument(pdfDoc) {
  if (!pdfDoc) return;
  try {
    if (typeof pdfDoc.cleanup === 'function') {
      await pdfDoc.cleanup();
    }
  } catch {
    // Ignore cleanup errors
  }
  try {
    if (typeof pdfDoc.destroy === 'function') {
      await pdfDoc.destroy();
    } else if (typeof pdfDoc.loadingTask?.destroy === 'function') {
      await pdfDoc.loadingTask.destroy();
    }
  } catch {
    // Ignore destroy errors
  }
}

/**
 * Load a PDF document from a Blob/File safely.
 */
export async function loadPdfDocument(blob) {
  const arrayBuffer = await blob.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(arrayBuffer),
    useSystemFonts: true,
    isEvalSupported: false,
  });

  try {
    return await loadingTask.promise;
  } catch (err) {
    try {
      if (typeof loadingTask.destroy === 'function') {
        await loadingTask.destroy();
      }
    } catch {
      // Ignore loadingTask cleanup errors
    }
    if (err?.name === 'PasswordException') {
      throw new Error('This PDF is password-protected and cannot be read locally without unlocking it first.');
    }
    throw new Error('Unable to parse PDF file. It may be corrupted or malformed.');
  }
}

/**
 * Render a single PDF page onto a canvas element or return an offscreen canvas.
 */
export async function renderPdfPageToCanvas(pdfDoc, pageNumber, scale = 1.6, targetCanvas = null) {
  const page = await pdfDoc.getPage(pageNumber);
  const viewport = page.getViewport({ scale });
  const canvas = targetCanvas || document.createElement('canvas');
  const ctx = canvas.getContext('2d', { alpha: false });

  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const renderTask = page.render({ canvasContext: ctx, viewport });
  await renderTask.promise;
  if (typeof page.cleanup === 'function') {
    page.cleanup();
  }
  return canvas;
}

/**
 * Extract embedded selectable text from PDF pages (fast path for digital PDFs).
 */
export async function extractEmbeddedPdfText(pdfDoc, maxPages = 20) {
  const totalPages = pdfDoc.numPages;
  const pagesToRead = Math.min(totalPages, maxPages);
  const pageTexts = [];

  for (let i = 1; i <= pagesToRead; i++) {
    const page = await pdfDoc.getPage(i);
    const content = await page.getTextContent();
    const strings = content.items.map((item) => item.str || '').filter(Boolean);
    pageTexts.push(strings.join(' '));
    if (typeof page.cleanup === 'function') {
      page.cleanup();
    }
  }

  return {
    text: pageTexts.join('\n\n').trim(),
    totalPages,
    pagesProcessed: pagesToRead,
  };
}

/**
 * Generate a lightweight thumbnail data URL for the first page of a PDF.
 */
export async function generatePdfThumbnail(blob) {
  let pdfDoc = null;
  try {
    pdfDoc = await loadPdfDocument(blob);
    const canvas = await renderPdfPageToCanvas(pdfDoc, 1, 0.55);
    return {
      thumbnailDataUrl: canvas.toDataURL('image/jpeg', 0.75),
      pageCount: pdfDoc.numPages,
    };
  } catch {
    return { thumbnailDataUrl: null, pageCount: 0 };
  } finally {
    await destroyPdfDocument(pdfDoc);
  }
}
