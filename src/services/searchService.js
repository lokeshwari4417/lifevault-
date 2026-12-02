import { getShortFileType } from '../utils/formatters.js';
import { getExpiryStatus } from './dateExtractionService.js';

/**
 * Local multi-field document search with field match metadata and snippets.
 */
export function searchDocuments(documents = [], query = '', filters = {}) {
  const q = (query || '').trim().toLowerCase();
  const {
    category = 'all',
    fileType = 'all',
    expiryFilter = 'all',
    dateFilter = 'all',
  } = filters;

  const nowMs = Date.now();
  const results = [];

  for (const doc of documents) {
    if (category !== 'all' && doc.category !== category) continue;

    const shortType = getShortFileType(doc.mimeType, doc.originalFileName);
    if (fileType !== 'all' && shortType !== fileType) continue;

    if (dateFilter !== 'all') {
      const uploadedMs = new Date(doc.uploadTimestamp).getTime();
      const ageDays = (nowMs - uploadedMs) / 86400000;
      if (dateFilter === '7d' && ageDays > 7) continue;
      if (dateFilter === '30d' && ageDays > 30) continue;
      if (dateFilter === '90d' && ageDays > 90) continue;
    }

    const expStatus = getExpiryStatus(doc.confirmedExpiryDate);
    if (expiryFilter === 'expired' && expStatus.code !== 'expired') continue;
    if (
      expiryFilter === 'expiring_soon' &&
      expStatus.code !== 'expiring_7' &&
      expStatus.code !== 'expiring_30'
    ) {
      continue;
    }
    if (expiryFilter === 'valid' && expStatus.code !== 'valid' && expStatus.code !== 'expiring_90') {
      continue;
    }

    if (!q) {
      results.push({ doc, matchedFields: [], snippet: '' });
      continue;
    }

    const matchedFields = [];
    const nameMatch =
      (doc.displayName || '').toLowerCase().includes(q) ||
      (doc.originalFileName || '').toLowerCase().includes(q);
    if (nameMatch) matchedFields.push('Name');

    if ((doc.category || '').toLowerCase().includes(q)) {
      matchedFields.push('Category');
    }

    if (shortType.toLowerCase().includes(q)) {
      matchedFields.push('File Type');
    }

    const keywordsMatch = (doc.keywords || []).some((k) => k.toLowerCase().includes(q));
    if (keywordsMatch) matchedFields.push('Keywords');

    const dateMatch =
      (doc.confirmedExpiryDate || '').toLowerCase().includes(q) ||
      (doc.detectedDates || []).some(
        (d) =>
          (d.isoDate || '').toLowerCase().includes(q) ||
          (d.rawText || '').toLowerCase().includes(q)
      );
    if (dateMatch) matchedFields.push('Dates');

    const ocrLower = (doc.ocrText || '').toLowerCase();
    const ocrIndex = ocrLower.indexOf(q);
    let snippet = '';
    if (ocrIndex !== -1) {
      matchedFields.push('OCR Text');
      const start = Math.max(0, ocrIndex - 55);
      const end = Math.min(doc.ocrText.length, ocrIndex + q.length + 85);
      snippet =
        (start > 0 ? '...' : '') +
        doc.ocrText.slice(start, end).replace(/\s+/g, ' ').trim() +
        (end < doc.ocrText.length ? '...' : '');
    }

    if (matchedFields.length > 0) {
      results.push({ doc, matchedFields, snippet });
    }
  }

  return results;
}
