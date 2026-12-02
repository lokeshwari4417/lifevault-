import { dbApi, STORES } from './db.js';
import { computeSha256 } from './duplicateService.js';
import { extractDocumentText, generateImageThumbnail } from './ocrService.js';
import { generatePdfThumbnail } from './pdfService.js';
import { classifyDocument } from './classificationService.js';
import { extractDatesFromText } from './dateExtractionService.js';
import { CATEGORIES } from '../utils/constants.js';
import { sanitizeKeywords, sanitizeMultilineText, sanitizeText } from '../utils/sanitize.js';

function createId(prefix = 'doc') {
  if (globalThis.crypto?.randomUUID) {
    return `${prefix}_${globalThis.crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export async function logActivity(type, message, documentName = '') {
  const entry = {
    id: createId('act'),
    type,
    message: sanitizeText(message, 200),
    documentName: sanitizeText(documentName, 140),
    timestamp: new Date().toISOString(),
  };
  await dbApi.put(STORES.ACTIVITIES, entry);
  return entry;
}

export async function fetchAllDocuments() {
  const docs = await dbApi.getAll(STORES.DOCUMENTS);
  return docs.sort((a, b) => new Date(b.uploadTimestamp) - new Date(a.uploadTimestamp));
}

export async function fetchAllActivities() {
  const acts = await dbApi.getAll(STORES.ACTIVITIES);
  return acts.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, 60);
}

/**
 * Analyze a validated file locally (SHA-256 hash, thumbnail, OCR, classification, date extraction)
 * without automatically writing until confirmed or auto-saved.
 */
export async function analyzeFileLocally(file, options = {}) {
  const { runOcr = true, onProgress = () => {} } = options;

  onProgress({ stage: 'Generating SHA-256 integrity hash...', progress: 5 });
  const sha256Hash = await computeSha256(file);

  const isPdf =
    file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

  let thumbnailDataUrl = null;
  let pageCount = 1;

  onProgress({ stage: 'Creating preview thumbnail...', progress: 12 });
  if (isPdf) {
    const thumbRes = await generatePdfThumbnail(file);
    thumbnailDataUrl = thumbRes.thumbnailDataUrl;
    pageCount = thumbRes.pageCount || 1;
  } else {
    thumbnailDataUrl = await generateImageThumbnail(file);
  }

  let ocrText = '';
  let ocrConfidence = 0;
  let ocrMethod = 'Skipped';
  let ocrWarning = null;

  if (runOcr) {
    const ocrResult = await extractDocumentText(file, file.type, file.name, (prog) => {
      onProgress({
        stage: prog.stage,
        progress: Math.min(92, Math.max(15, prog.progress)),
      });
    });
    ocrText = ocrResult.text;
    ocrConfidence = ocrResult.confidence;
    ocrMethod = ocrResult.sourceMethod;
    ocrWarning = ocrResult.warning;
    pageCount = ocrResult.pageCount || pageCount;
  }

  onProgress({ stage: 'Running local rule-based classification & date extraction...', progress: 96 });
  const classification = classifyDocument({ text: ocrText, fileName: file.name });
  const dateInfo = extractDatesFromText(ocrText);

  onProgress({ stage: 'Analysis complete', progress: 100 });

  return {
    file,
    originalFileName: sanitizeText(file.name, 200),
    displayName: sanitizeText(classification.suggestedTitle || file.name, 200),
    mimeType: file.type || (isPdf ? 'application/pdf' : 'image/jpeg'),
    fileSize: file.size,
    sha256Hash,
    thumbnailDataUrl,
    pageCount,
    ocrText: sanitizeMultilineText(ocrText),
    ocrConfidence,
    ocrMethod,
    ocrWarning,
    category: classification.category,
    classificationConfidence: classification.confidence,
    detectedSubtype: classification.detectedSubtype,
    keywords: sanitizeKeywords(classification.matchedKeywords),
    detectedDates: dateInfo.detectedDates,
    confirmedExpiryDate: dateInfo.suggestedExpiryDate || '',
    needsDateVerification: dateInfo.needsVerification,
    processingStatus: ocrWarning ? 'needs_review' : 'completed',
  };
}

/**
 * Save analyzed document record into IndexedDB.
 */
export async function saveAnalyzedDocument(analyzed, userOverrides = {}) {
  const now = new Date().toISOString();
  const category = CATEGORIES.includes(userOverrides.category)
    ? userOverrides.category
    : CATEGORIES.includes(analyzed.category)
    ? analyzed.category
    : 'Other Documents';

  const record = {
    id: createId('doc'),
    originalFileName: sanitizeText(analyzed.originalFileName, 200),
    displayName: sanitizeText(
      userOverrides.displayName || analyzed.displayName || analyzed.originalFileName,
      200
    ),
    mimeType: analyzed.mimeType,
    fileSize: analyzed.fileSize,
    fileBlob: analyzed.file,
    thumbnailDataUrl: analyzed.thumbnailDataUrl || null,
    sha256Hash: analyzed.sha256Hash,
    ocrText: sanitizeMultilineText(
      userOverrides.ocrText !== undefined ? userOverrides.ocrText : analyzed.ocrText
    ),
    ocrConfidence: analyzed.ocrConfidence || 0,
    ocrMethod: analyzed.ocrMethod || '',
    category,
    classificationConfidence: analyzed.classificationConfidence || 0,
    keywords: sanitizeKeywords(
      userOverrides.keywords !== undefined ? userOverrides.keywords : analyzed.keywords
    ),
    detectedDates: analyzed.detectedDates || [],
    confirmedExpiryDate: sanitizeText(
      userOverrides.confirmedExpiryDate !== undefined
        ? userOverrides.confirmedExpiryDate
        : analyzed.confirmedExpiryDate || '',
      20
    ),
    notes: sanitizeMultilineText(userOverrides.notes || '', 2000),
    pageCount: analyzed.pageCount || 1,
    uploadTimestamp: now,
    lastModifiedTimestamp: now,
    processingStatus: 'completed',
    userConfirmed: Boolean(userOverrides.userConfirmed),
    pinned: Boolean(userOverrides.pinned),
  };

  await dbApi.put(STORES.DOCUMENTS, record);
  await logActivity('upload', `Uploaded "${record.displayName}" to ${record.category}`, record.displayName);
  return record;
}

/**
 * Update existing document metadata in IndexedDB.
 * Respects userConfirmed metadata and never overwrites user edits automatically.
 */
export async function updateDocumentRecord(docId, updates = {}) {
  const existing = await dbApi.getByKey(STORES.DOCUMENTS, docId);
  if (!existing) {
    throw new Error('Document record not found in local IndexedDB storage.');
  }

  const next = {
    ...existing,
    displayName:
      updates.displayName !== undefined
        ? sanitizeText(updates.displayName, 200) || existing.displayName
        : existing.displayName,
    category:
      updates.category !== undefined && CATEGORIES.includes(updates.category)
        ? updates.category
        : existing.category,
    keywords:
      updates.keywords !== undefined
        ? sanitizeKeywords(updates.keywords)
        : existing.keywords,
    confirmedExpiryDate:
      updates.confirmedExpiryDate !== undefined
        ? sanitizeText(updates.confirmedExpiryDate, 20)
        : existing.confirmedExpiryDate,
    ocrText:
      updates.ocrText !== undefined
        ? sanitizeMultilineText(updates.ocrText)
        : existing.ocrText,
    notes:
      updates.notes !== undefined
        ? sanitizeMultilineText(updates.notes, 2000)
        : existing.notes,
    detectedDates:
      updates.detectedDates !== undefined ? updates.detectedDates : existing.detectedDates,
    ocrConfidence:
      updates.ocrConfidence !== undefined ? updates.ocrConfidence : existing.ocrConfidence,
    ocrMethod: updates.ocrMethod !== undefined ? updates.ocrMethod : existing.ocrMethod,
    processingStatus: updates.processingStatus || existing.processingStatus,
    userConfirmed:
      updates.userConfirmed !== undefined ? Boolean(updates.userConfirmed) : true,
    pinned:
      updates.pinned !== undefined ? Boolean(updates.pinned) : Boolean(existing.pinned),
    lastModifiedTimestamp: new Date().toISOString(),
  };

  await dbApi.put(STORES.DOCUMENTS, next);
  await logActivity('edit', `Updated "${next.displayName}"`, next.displayName);
  return next;
}

export async function deleteDocumentRecord(docId) {
  const existing = await dbApi.getByKey(STORES.DOCUMENTS, docId);
  if (!existing) return false;
  await dbApi.delete(STORES.DOCUMENTS, docId);
  await logActivity('delete', `Deleted "${existing.displayName}"`, existing.displayName);
  return true;
}

export async function deleteMultipleDocuments(docIds = []) {
  for (const id of docIds) {
    const existing = await dbApi.getByKey(STORES.DOCUMENTS, id);
    if (existing) {
      await dbApi.delete(STORES.DOCUMENTS, id);
    }
  }
  await logActivity('delete', `Bulk deleted ${docIds.length} document(s)`);
}

export async function bulkUpdateDocumentCategory(docIds = [], newCategory) {
  if (!CATEGORIES.includes(newCategory)) throw new Error('Invalid category selected.');
  const now = new Date().toISOString();
  for (const id of docIds) {
    const existing = await dbApi.getByKey(STORES.DOCUMENTS, id);
    if (existing) {
      await dbApi.put(STORES.DOCUMENTS, {
        ...existing,
        category: newCategory,
        userConfirmed: true,
        lastModifiedTimestamp: now,
      });
    }
  }
  await logActivity('edit', `Moved ${docIds.length} document(s) to ${newCategory}`);
}

export function downloadOriginalDocument(doc) {
  if (!doc?.fileBlob) {
    throw new Error('Original file binary is unavailable for download.');
  }
  const url = URL.createObjectURL(doc.fileBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = doc.originalFileName || `${doc.displayName || 'document'}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
