function stripControlChars(str, preserveNewlines = false) {
  let out = '';
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    if (code === 127) continue;
    if (code < 32) {
      if (preserveNewlines && (code === 9 || code === 10 || code === 13)) {
        out += str[i];
      } else if (!preserveNewlines) {
        out += ' ';
      }
      continue;
    }
    out += str[i];
  }
  return out;
}

/**
 * Sanitize user-entered text metadata safely for storage and display.
 * Removes control characters, angle brackets, and limits length.
 */
export function sanitizeText(value, maxLength = 240) {
  if (typeof value !== 'string') return '';
  return stripControlChars(value, false)
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/**
 * Sanitize multi-line text such as OCR edits or notes while preserving newlines.
 */
export function sanitizeMultilineText(value, maxLength = 150000) {
  if (typeof value !== 'string') return '';
  return stripControlChars(value, true).slice(0, maxLength);
}

export function sanitizeKeywords(keywordsInput) {
  const arr = Array.isArray(keywordsInput)
    ? keywordsInput
    : String(keywordsInput || '').split(',');
  const seen = new Set();
  const clean = [];
  for (const item of arr) {
    const k = sanitizeText(item, 48).toLowerCase();
    if (k && !seen.has(k)) {
      seen.add(k);
      clean.push(k);
    }
    if (clean.length >= 20) break;
  }
  return clean;
}

export function stripFileExtension(fileName = '') {
  return fileName.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
}
