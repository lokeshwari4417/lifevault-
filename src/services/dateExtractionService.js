import { isValidIsoDateString } from '../utils/validation.js';

const MONTH_MAP = {
  jan: 1, january: 1,
  feb: 2, february: 2,
  mar: 3, march: 3,
  apr: 4, april: 4,
  may: 5,
  jun: 6, june: 6,
  jul: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  oct: 10, october: 10,
  nov: 11, november: 11,
  dec: 12, december: 12,
};

const EXPIRY_CONTEXT_RE =
  /\b(expir(?:y|es|ing|ation)?|valid\s*(?:until|upto|up\s*to|thru|through|till)?|validity|date\s*of\s*expiry|renewal(?:\s*date)?|due\s*date|end\s*date|policy\s*end|maturity(?:\s*date)?|good\s*thru)\b/i;

const NON_EXPIRY_CONTEXT_RE =
  /\b(date\s*of\s*birth|d\.?o\.?b\.?|birth\s*date|born|issue\s*date|date\s*of\s*issue|issued(?:\s*on)?|statement\s*date|billing\s*date|invoice\s*date|joining\s*date|admission\s*date|printed\s*on|generated\s*on|enrollment)\b/i;

function pad2(n) {
  return String(n).padStart(2, '0');
}

function buildIso(year, month, day) {
  if (year < 1900 || year > 2150) return null;
  const iso = `${year}-${pad2(month)}-${pad2(day)}`;
  return isValidIsoDateString(iso) ? iso : null;
}

/**
 * Extract candidate dates from OCR text and classify each by nearby context.
 * Distinguishes Date of Birth / Issue Date from Expiry / Validity / Renewal Date.
 */
export function extractDatesFromText(text = '') {
  if (!text || typeof text !== 'string') {
    return {
      detectedDates: [],
      suggestedExpiryDate: '',
      needsVerification: false,
    };
  }

  const matches = [];

  // 1. YYYY-MM-DD or YYYY/MM/DD
  const isoRegex = /\b(19\d{2}|20\d{2}|21\d{2})[-/](0?[1-9]|1[0-2])[-/](0?[1-9]|[12]\d|3[01])\b/g;
  for (const m of text.matchAll(isoRegex)) {
    const iso = buildIso(Number(m[1]), Number(m[2]), Number(m[3]));
    if (iso) matches.push({ raw: m[0], isoDate: iso, index: m.index });
  }

  // 2. DD/MM/YYYY, DD-MM-YYYY, DD.MM.YYYY (with intelligent MM/DD fallback when >12)
  const dmyRegex = /\b(0?[1-9]|[12]\d|3[01])[/.-](0?[1-9]|1[0-2])[/.-](19\d{2}|20\d{2}|21\d{2})\b/g;
  for (const m of text.matchAll(dmyRegex)) {
    const first = Number(m[1]);
    const second = Number(m[2]);
    const year = Number(m[3]);
    let iso = buildIso(year, second, first);
    if (!iso && first <= 12) {
      iso = buildIso(year, first, second);
    }
    if (iso) matches.push({ raw: m[0], isoDate: iso, index: m.index });
  }

  // 3. DD MMM YYYY or DD Month YYYY (e.g., 14 Aug 2028)
  const dMonYRegex =
    /\b(0?[1-9]|[12]\d|3[01])[\s,-]+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)[\s,.-]+(19\d{2}|20\d{2}|21\d{2})\b/gi;
  for (const m of text.matchAll(dMonYRegex)) {
    const day = Number(m[1]);
    const mon = MONTH_MAP[m[2].toLowerCase()];
    const year = Number(m[3]);
    const iso = buildIso(year, mon, day);
    if (iso) matches.push({ raw: m[0], isoDate: iso, index: m.index });
  }

  // 4. MMM DD, YYYY (e.g., Aug 14, 2028)
  const monDYRegex =
    /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(0?[1-9]|[12]\d|3[01])(?:st|nd|rd|th)?,?\s+(19\d{2}|20\d{2}|21\d{2})\b/gi;
  for (const m of text.matchAll(monDYRegex)) {
    const mon = MONTH_MAP[m[1].toLowerCase()];
    const day = Number(m[2]);
    const year = Number(m[3]);
    const iso = buildIso(year, mon, day);
    if (iso) matches.push({ raw: m[0], isoDate: iso, index: m.index });
  }

  // Deduplicate by isoDate + position and score context
  const seenKey = new Set();
  const detectedDates = [];

  for (const item of matches) {
    const key = `${item.isoDate}@${Math.floor(item.index / 12)}`;
    if (seenKey.has(key)) continue;
    seenKey.add(key);

    const lineStart = Math.max(0, text.lastIndexOf('\n', item.index - 1) + 1);
    const nextNewline = text.indexOf('\n', item.index + item.raw.length);
    const lineEnd = nextNewline === -1 ? text.length : nextNewline;

    const start = Math.max(lineStart, item.index - 55);
    const end = Math.min(lineEnd, item.index + item.raw.length + 35);
    const before = text.slice(start, item.index);
    const after = text.slice(item.index + item.raw.length, end);
    const snippet = text.slice(start, end).replace(/\s+/g, ' ').trim();

    // Preceding label on the same line is strongest; only check trailing text if preceding text has no label
    const beforeExpiry = before.match(EXPIRY_CONTEXT_RE);
    const beforeNonExpiry = before.match(NON_EXPIRY_CONTEXT_RE);
    const expiryMatch = beforeExpiry || (!beforeNonExpiry ? after.match(EXPIRY_CONTEXT_RE) : null);
    const nonExpiryMatch = beforeNonExpiry || (!beforeExpiry ? after.match(NON_EXPIRY_CONTEXT_RE) : null);

    let role = 'uncertain';
    let label = 'Unlabeled Date (Verify)';
    let confidence = 40;

    if (nonExpiryMatch && !expiryMatch) {
      const token = nonExpiryMatch[0].toLowerCase();
      if (/birth|dob|born/.test(token)) {
        role = 'birth';
        label = 'Date of Birth';
      } else if (/issue/.test(token)) {
        role = 'issue';
        label = 'Issue Date';
      } else {
        role = 'reference';
        label = 'Document / Billing Date';
      }
      confidence = 85;
    } else if (expiryMatch) {
      role = 'expiry';
      label = `Detected Expiry (${expiryMatch[0].trim()})`;
      confidence = nonExpiryMatch ? 65 : 90;
    }

    detectedDates.push({
      isoDate: item.isoDate,
      rawText: item.raw,
      context: snippet,
      role,
      label,
      confidence,
    });
  }

  // Pick best expiry candidate (explicit expiry role with highest confidence)
  const expiryCandidates = detectedDates
    .filter((d) => d.role === 'expiry')
    .sort((a, b) => b.confidence - a.confidence);

  let suggestedExpiryDate = '';
  let needsVerification = false;

  if (expiryCandidates.length > 0) {
    suggestedExpiryDate = expiryCandidates[0].isoDate;
    needsVerification = expiryCandidates[0].confidence < 80 || expiryCandidates.length > 1;
  } else if (detectedDates.some((d) => d.role === 'uncertain')) {
    needsVerification = true;
  }

  return {
    detectedDates,
    suggestedExpiryDate,
    needsVerification,
  };
}

/**
 * Compute deterministic expiry status relative to local today's date.
 */
export function getExpiryStatus(confirmedExpiryDate) {
  if (!confirmedExpiryDate || !isValidIsoDateString(confirmedExpiryDate)) {
    return {
      code: 'none',
      label: 'No Expiry Date',
      badgeClass: 'lv-badge-neutral',
      daysRemaining: null,
    };
  }

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const [y, m, d] = confirmedExpiryDate.split('-').map(Number);
  const expiry = new Date(y, m - 1, d);
  const diffDays = Math.round((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    const overdue = Math.abs(diffDays);
    return {
      code: 'expired',
      label: overdue === 1 ? 'Expired 1 day ago' : `Expired ${overdue} days ago`,
      shortLabel: 'Expired',
      badgeClass: 'lv-badge-danger',
      daysRemaining: diffDays,
    };
  }
  if (diffDays <= 7) {
    return {
      code: 'expiring_7',
      label: diffDays === 0 ? 'Expires today' : `Expires in ${diffDays}d`,
      shortLabel: 'Within 7 Days',
      badgeClass: 'lv-badge-danger',
      daysRemaining: diffDays,
    };
  }
  if (diffDays <= 30) {
    return {
      code: 'expiring_30',
      label: `Expires in ${diffDays}d`,
      shortLabel: 'Within 30 Days',
      badgeClass: 'lv-badge-warning',
      daysRemaining: diffDays,
    };
  }
  if (diffDays <= 90) {
    return {
      code: 'expiring_90',
      label: `Expires in ${diffDays}d`,
      shortLabel: 'Within 90 Days',
      badgeClass: 'lv-badge-purple',
      daysRemaining: diffDays,
    };
  }

  return {
    code: 'valid',
    label: `Valid (${diffDays}d left)`,
    shortLabel: 'Valid',
    badgeClass: 'lv-badge-success',
    daysRemaining: diffDays,
  };
}
