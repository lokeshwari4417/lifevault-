/**
 * Format byte size into human-readable units.
 */
export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const exp = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const val = bytes / Math.pow(1024, exp);
  return `${val >= 10 || exp === 0 ? val.toFixed(0) : val.toFixed(1)} ${units[exp]}`;
}

/**
 * Format ISO date string or timestamp into localized readable date.
 */
export function formatDate(input, options = {}) {
  if (!input) return '—';
  const d = typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input)
    ? new Date(`${input}T00:00:00`)
    : new Date(input);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...options,
  });
}

export function formatDateTime(input) {
  if (!input) return '—';
  const d = new Date(input);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getShortFileType(mimeType, fileName = '') {
  if (mimeType === 'application/pdf' || fileName.toLowerCase().endsWith('.pdf')) return 'PDF';
  if (mimeType === 'image/png' || fileName.toLowerCase().endsWith('.png')) return 'PNG';
  if (
    mimeType === 'image/jpeg' ||
    mimeType === 'image/jpg' ||
    /\.jpe?g$/i.test(fileName)
  ) {
    return 'JPG';
  }
  return 'FILE';
}

export function getCategoryBadgeClass(category) {
  switch (category) {
    case 'Identity Documents':
    case 'Property Documents':
    case 'Employment Documents':
      return 'lv-badge-lavender';
    case 'Educational Documents':
    case 'Bills & Receipts':
      return 'lv-badge-sage';
    case 'Insurance Documents':
    case 'Financial Documents':
      return 'lv-badge-peach';
    case 'Medical Documents':
      return 'lv-badge-rose';
    default:
      return 'lv-badge-neutral';
  }
}

export function toIsoDateInput(dateVal) {
  if (!dateVal) return '';
  if (typeof dateVal === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateVal)) return dateVal;
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}
