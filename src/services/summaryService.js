import { formatDate } from '../utils/formatters.js';

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'your', 'are', 'was',
  'were', 'have', 'has', 'had', 'not', 'but', 'all', 'any', 'can', 'will',
  'one', 'two', 'per', 'date', 'name', 'page', 'number', 'no', 'of', 'in',
  'to', 'on', 'at', 'by', 'as', 'is', 'it', 'be', 'or', 'an', 'if',
]);

const IDENTIFIER_PATTERNS = [
  { label: 'PAN Format Detected', regex: /\b[A-Z]{5}[0-9]{4}[A-Z]\b/ },
  { label: 'Aadhaar Pattern Detected', regex: /\b\d{4}\s\d{4}\s\d{4}\b/ },
  { label: 'GSTIN Pattern Detected', regex: /\b\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]\b/ },
  { label: 'IFSC Code Detected', regex: /\b[A-Z]{4}0[A-Z0-9]{6}\b/ },
  { label: 'Policy / Reference Number Detected', regex: /\b(?:policy|invoice|receipt|certificate|passport)\s*(?:no|number|#)[:.\s-]*([A-Z0-9/-]{5,20})\b/i },
];

export const INSUFFICIENT_SUMMARY_TEXT =
  'Not enough readable text to generate a reliable summary.';

/**
 * Local extractive summarization and keyword extraction.
 * Never invents facts or calls external AI APIs.
 */
export function generateDocumentSummary(doc) {
  const ocrText = (doc?.ocrText || '').trim();
  const alphaNumCount = (ocrText.match(/[a-zA-Z0-9]/g) || []).length;
  const words = ocrText.split(/\s+/).filter((w) => w.length >= 2);

  // Extract top keywords from text + saved keywords
  const freq = new Map();
  for (const raw of words) {
    const w = raw.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (w.length < 3 || STOP_WORDS.has(w) || /^\d+$/.test(w)) continue;
    freq.set(w, (freq.get(w) || 0) + 1);
  }

  const extractedKeywords = [...freq.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([word]) => word);

  const combinedKeywords = Array.from(
    new Set([...(doc?.keywords || []), ...extractedKeywords])
  ).slice(0, 10);

  // Detect document identifier types safely (shows labels, avoids unnecessarily printing full sensitive IDs)
  const detectedIdentifiers = [];
  for (const pat of IDENTIFIER_PATTERNS) {
    if (pat.regex.test(ocrText)) {
      detectedIdentifiers.push(pat.label);
    }
  }

  const importantDates = [];
  if (doc?.confirmedExpiryDate) {
    importantDates.push({
      label: 'Confirmed Expiry Date',
      value: formatDate(doc.confirmedExpiryDate),
    });
  }
  if (Array.isArray(doc?.detectedDates)) {
    for (const d of doc.detectedDates.slice(0, 4)) {
      if (d.isoDate !== doc?.confirmedExpiryDate) {
        importantDates.push({
          label: d.label || 'Detected Date',
          value: formatDate(d.isoDate),
        });
      }
    }
  }

  if (alphaNumCount < 35 || words.length < 6) {
    return {
      title: doc?.displayName || doc?.originalFileName || 'Untitled Document',
      category: doc?.category || 'Other Documents',
      keywords: combinedKeywords,
      importantDates,
      detectedIdentifiers,
      summaryText: INSUFFICIENT_SUMMARY_TEXT,
      hasEnoughText: false,
    };
  }

  // Split into meaningful lines/sentences and score by keyword density + position
  const sentences = ocrText
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.replace(/\s+/g, ' ').trim())
    .filter((s) => s.length >= 20 && s.length <= 260);

  if (sentences.length === 0) {
    return {
      title: doc?.displayName || doc?.originalFileName || 'Untitled Document',
      category: doc?.category || 'Other Documents',
      keywords: combinedKeywords,
      importantDates,
      detectedIdentifiers,
      summaryText: INSUFFICIENT_SUMMARY_TEXT,
      hasEnoughText: false,
    };
  }

  const keywordSet = new Set(combinedKeywords);
  const scored = sentences.map((sentence, idx) => {
    const tokens = sentence.toLowerCase().split(/\s+/);
    let score = idx < 3 ? 2 : 0; // slight lead-sentence bonus
    for (const t of tokens) {
      const clean = t.replace(/[^a-z0-9]/g, '');
      if (keywordSet.has(clean)) score += 2;
    }
    // Prefer sentences with clear alphanumeric content over noisy OCR fragments
    const ratio = (sentence.match(/[a-zA-Z0-9\s]/g) || []).length / sentence.length;
    if (ratio < 0.7) score -= 3;
    return { sentence, idx, score };
  });

  const topSentences = scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .sort((a, b) => a.idx - b.idx)
    .map((item) => item.sentence);

  return {
    title: doc?.displayName || doc?.originalFileName || 'Untitled Document',
    category: doc?.category || 'Other Documents',
    keywords: combinedKeywords,
    importantDates,
    detectedIdentifiers,
    summaryText: topSentences.join(' '),
    hasEnoughText: true,
  };
}
