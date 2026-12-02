import { dbApi, STORES } from './db.js';
import { CATEGORIES } from '../utils/constants.js';
import { sanitizeKeywords, sanitizeMultilineText, sanitizeText } from '../utils/sanitize.js';

const BACKUP_FORMAT = 'lifevault-backup';
const BACKUP_VERSION = 1;

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to serialize document file for backup.'));
    reader.readAsDataURL(blob);
  });
}

function base64ToBlob(base64, mimeType = 'application/octet-stream') {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

/**
 * Export full local vault (documents + blobs + activities + settings) as downloadable JSON package.
 */
export async function exportVaultBackup() {
  const [documents, activities, settings] = await Promise.all([
    dbApi.getAll(STORES.DOCUMENTS),
    dbApi.getAll(STORES.ACTIVITIES),
    dbApi.getAll(STORES.SETTINGS),
  ]);

  const serializedDocs = [];
  for (const doc of documents) {
    let fileBase64 = '';
    if (doc.fileBlob instanceof Blob) {
      fileBase64 = await blobToBase64(doc.fileBlob);
    }
    serializedDocs.push({
      ...doc,
      fileBlob: undefined,
      fileBase64,
    });
  }

  const payload = {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    documentCount: serializedDocs.length,
    documents: serializedDocs,
    activities,
    settings,
  };

  const jsonBlob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
  const url = URL.createObjectURL(jsonBlob);
  const a = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `lifevault-backup-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  return serializedDocs.length;
}

/**
 * Parse and validate an uploaded LifeVault backup JSON file before restoring.
 */
export async function parseAndValidateBackupFile(file) {
  if (!file) throw new Error('No backup file selected.');
  if (!file.name.toLowerCase().endsWith('.json')) {
    throw new Error('Invalid backup file format. Please select a .json LifeVault backup file.');
  }

  let parsed;
  try {
    const text = await file.text();
    parsed = JSON.parse(text);
  } catch {
    throw new Error('Backup file contains invalid JSON and cannot be read.');
  }

  if (
    !parsed ||
    parsed.format !== BACKUP_FORMAT ||
    typeof parsed.version !== 'number' ||
    !Array.isArray(parsed.documents)
  ) {
    throw new Error('This file is not a valid LifeVault backup package.');
  }

  if (parsed.version > BACKUP_VERSION) {
    throw new Error(`Backup version ${parsed.version} is newer than this app supports.`);
  }

  for (const doc of parsed.documents) {
    if (!doc.id || !doc.originalFileName || typeof doc.fileBase64 !== 'string') {
      throw new Error('Backup package is corrupted: one or more document records are incomplete.');
    }
  }

  return {
    exportedAt: parsed.exportedAt || null,
    documentCount: parsed.documents.length,
    documents: parsed.documents,
    activities: Array.isArray(parsed.activities) ? parsed.activities : [],
    settings: Array.isArray(parsed.settings) ? parsed.settings : [],
  };
}

/**
 * Restore validated backup records into IndexedDB.
 * mode: 'merge' (adds missing IDs, keeps existing) | 'replace' (clears and restores)
 */
export async function restoreValidatedBackup(validatedBackup, mode = 'merge') {
  if (mode === 'replace') {
    await dbApi.clearAllStores();
  }

  const existingDocs = mode === 'merge' ? await dbApi.getAll(STORES.DOCUMENTS) : [];
  const existingIds = new Set(existingDocs.map((d) => d.id));

  let restoredCount = 0;
  let skippedCount = 0;

  for (const rawDoc of validatedBackup.documents) {
    if (mode === 'merge' && existingIds.has(rawDoc.id)) {
      skippedCount += 1;
      continue;
    }

    const fileBlob = base64ToBlob(
      rawDoc.fileBase64,
      rawDoc.mimeType || 'application/octet-stream'
    );

    const cleanDoc = {
      id: sanitizeText(rawDoc.id, 80),
      originalFileName: sanitizeText(rawDoc.originalFileName, 200),
      displayName: sanitizeText(rawDoc.displayName || rawDoc.originalFileName, 200),
      mimeType: rawDoc.mimeType || 'application/octet-stream',
      fileSize: Number(rawDoc.fileSize) || fileBlob.size,
      fileBlob,
      thumbnailDataUrl:
        typeof rawDoc.thumbnailDataUrl === 'string' &&
        rawDoc.thumbnailDataUrl.startsWith('data:image/')
          ? rawDoc.thumbnailDataUrl
          : null,
      sha256Hash: sanitizeText(rawDoc.sha256Hash || '', 128),
      ocrText: sanitizeMultilineText(rawDoc.ocrText || ''),
      ocrConfidence: Number(rawDoc.ocrConfidence) || 0,
      ocrMethod: sanitizeText(rawDoc.ocrMethod || '', 80),
      category: CATEGORIES.includes(rawDoc.category) ? rawDoc.category : 'Other Documents',
      classificationConfidence: Number(rawDoc.classificationConfidence) || 0,
      keywords: sanitizeKeywords(rawDoc.keywords || []),
      detectedDates: Array.isArray(rawDoc.detectedDates) ? rawDoc.detectedDates : [],
      confirmedExpiryDate: sanitizeText(rawDoc.confirmedExpiryDate || '', 20),
      notes: sanitizeMultilineText(rawDoc.notes || '', 2000),
      pageCount: Number(rawDoc.pageCount) || 1,
      uploadTimestamp: rawDoc.uploadTimestamp || new Date().toISOString(),
      lastModifiedTimestamp: rawDoc.lastModifiedTimestamp || new Date().toISOString(),
      processingStatus: rawDoc.processingStatus || 'completed',
      userConfirmed: Boolean(rawDoc.userConfirmed),
      pinned: Boolean(rawDoc.pinned),
    };

    await dbApi.put(STORES.DOCUMENTS, cleanDoc);
    restoredCount += 1;
  }

  for (const act of validatedBackup.activities) {
    if (act?.id && act?.message) {
      await dbApi.put(STORES.ACTIVITIES, act);
    }
  }

  for (const setting of validatedBackup.settings) {
    if (setting?.key) {
      await dbApi.put(STORES.SETTINGS, setting);
    }
  }

  return { restoredCount, skippedCount };
}
