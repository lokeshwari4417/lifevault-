/**
 * Compute SHA-256 hex digest of a Blob/File using browser Web Crypto API.
 */
export async function computeSha256(blobOrBuffer) {
  if (!globalThis.crypto?.subtle) {
    throw new Error('Web Crypto API (crypto.subtle) is unavailable in this context.');
  }
  const buffer =
    blobOrBuffer instanceof ArrayBuffer
      ? blobOrBuffer
      : await blobOrBuffer.arrayBuffer();
  const hashBuffer = await globalThis.crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Find exact SHA-256 hash matches against existing documents.
 */
export function findMatchingDocumentsByHash(hash, documents = [], excludeId = null) {
  if (!hash) return [];
  return documents.filter(
    (doc) => doc.sha256Hash === hash && (!excludeId || doc.id !== excludeId)
  );
}

/**
 * Group vault documents into exact-duplicate clusters (2+ files with identical SHA-256 hash).
 * Explicitly note: this detects exact byte-for-byte duplicates only.
 */
export function buildDuplicateGroups(documents = []) {
  const map = new Map();
  for (const doc of documents) {
    if (!doc.sha256Hash) continue;
    if (!map.has(doc.sha256Hash)) {
      map.set(doc.sha256Hash, []);
    }
    map.get(doc.sha256Hash).push(doc);
  }

  const groups = [];
  for (const [hash, docs] of map.entries()) {
    if (docs.length > 1) {
      const sorted = [...docs].sort(
        (a, b) => new Date(a.uploadTimestamp) - new Date(b.uploadTimestamp)
      );
      const original = sorted[0];
      const duplicates = sorted.slice(1);
      const wastedBytes = duplicates.reduce((sum, d) => sum + (d.fileSize || 0), 0);
      groups.push({
        hash,
        original,
        duplicates,
        all: sorted,
        count: sorted.length,
        wastedBytes,
      });
    }
  }

  return groups.sort((a, b) => b.wastedBytes - a.wastedBytes);
}
