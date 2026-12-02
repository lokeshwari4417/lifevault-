import { CATEGORIES } from '../utils/constants.js';
import { formatBytes, formatDate, getShortFileType } from '../utils/formatters.js';
import { getExpiryStatus } from './dateExtractionService.js';

function triggerDownload(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function escapeCsvCell(val) {
  const str = String(val ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Export CSV Document Inventory (never includes sensitive OCR content).
 */
export function exportInventoryCsv(documents = []) {
  const headers = [
    'Document Name',
    'Original Filename',
    'Category',
    'File Type',
    'File Size',
    'Upload Date',
    'Expiry Date',
    'Expiry Status',
  ];

  const rows = documents.map((doc) => {
    const exp = getExpiryStatus(doc.confirmedExpiryDate);
    return [
      doc.displayName || doc.originalFileName,
      doc.originalFileName,
      doc.category,
      getShortFileType(doc.mimeType, doc.originalFileName),
      formatBytes(doc.fileSize),
      formatDate(doc.uploadTimestamp),
      doc.confirmedExpiryDate ? formatDate(doc.confirmedExpiryDate) : 'None',
      exp.shortLabel || exp.label,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  const csv = [headers.join(','), ...rows].join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const stamp = new Date().toISOString().slice(0, 10);
  triggerDownload(blob, `lifevault-inventory-${stamp}.csv`);
}

/**
 * Export CSV Category Summary.
 */
export function exportCategorySummaryCsv(documents = []) {
  const headers = ['Category', 'Document Count', 'Total Storage'];
  const rows = CATEGORIES.map((cat) => {
    const matching = documents.filter((d) => d.category === cat);
    const totalSize = matching.reduce((sum, d) => sum + (d.fileSize || 0), 0);
    return [cat, matching.length, formatBytes(totalSize)].map(escapeCsvCell).join(',');
  });

  const csv = [headers.join(','), ...rows].join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const stamp = new Date().toISOString().slice(0, 10);
  triggerDownload(blob, `lifevault-category-summary-${stamp}.csv`);
}

/**
 * Export CSV Expiry Report.
 */
export function exportExpiryReportCsv(documents = []) {
  const headers = ['Document Name', 'Category', 'Expiry Date', 'Status', 'Days Remaining'];
  const withDates = documents
    .filter((d) => Boolean(d.confirmedExpiryDate))
    .sort((a, b) => a.confirmedExpiryDate.localeCompare(b.confirmedExpiryDate));

  const rows = withDates.map((doc) => {
    const exp = getExpiryStatus(doc.confirmedExpiryDate);
    return [
      doc.displayName || doc.originalFileName,
      doc.category,
      formatDate(doc.confirmedExpiryDate),
      exp.shortLabel || exp.label,
      exp.daysRemaining ?? '',
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  const csv = [headers.join(','), ...rows].join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const stamp = new Date().toISOString().slice(0, 10);
  triggerDownload(blob, `lifevault-expiry-report-${stamp}.csv`);
}

async function createPdfBase(title, subtitle) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  doc.setFillColor(150, 117, 212);
  doc.rect(0, 0, 595, 74, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('LifeVault', 40, 34);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(`${title}  •  Generated ${new Date().toLocaleDateString()}`, 40, 54);

  doc.setTextColor(119, 115, 131);
  doc.setFontSize(9.5);
  doc.text(subtitle, 40, 96);

  return doc;
}

/**
 * Export PDF Document Inventory Report (excludes sensitive OCR text).
 */
export async function exportInventoryPdf(documents = []) {
  const pdf = await createPdfBase(
    'Document Inventory Report',
    'Privacy notice: Raw OCR text is excluded from exported reports by default.'
  );

  let y = 124;
  pdf.setFillColor(242, 244, 250);
  pdf.rect(40, y - 14, 515, 22, 'F');
  pdf.setTextColor(32, 36, 58);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(9.5);
  pdf.text('Document Name', 48, y);
  pdf.text('Category', 235, y);
  pdf.text('Type / Size', 370, y);
  pdf.text('Expiry Status', 455, y);
  y += 22;

  pdf.setFont('helvetica', 'normal');
  for (const doc of documents) {
    if (y > 780) {
      pdf.addPage();
      y = 50;
    }
    const exp = getExpiryStatus(doc.confirmedExpiryDate);
    const name = (doc.displayName || doc.originalFileName || 'Untitled').slice(0, 32);
    const cat = (doc.category || '').slice(0, 22);
    const meta = `${getShortFileType(doc.mimeType, doc.originalFileName)} • ${formatBytes(doc.fileSize)}`;
    const status = doc.confirmedExpiryDate
      ? `${formatDate(doc.confirmedExpiryDate)} (${exp.shortLabel || exp.label})`
      : 'No Expiry';

    pdf.setTextColor(32, 36, 58);
    pdf.text(name, 48, y);
    pdf.setTextColor(114, 120, 139);
    pdf.text(cat, 235, y);
    pdf.text(meta, 370, y);
    pdf.text(status.slice(0, 24), 455, y);

    pdf.setDrawColor(233, 234, 241);
    pdf.line(40, y + 7, 555, y + 7);
    y += 22;
  }

  const stamp = new Date().toISOString().slice(0, 10);
  pdf.save(`lifevault-inventory-${stamp}.pdf`);
}

/**
 * Export PDF Category Summary or Expiry Report.
 */
export async function exportExpiryReportPdf(documents = []) {
  const pdf = await createPdfBase(
    'Document Expiry Report',
    'Overview of expired, upcoming, and valid expiry dates stored in your local vault.'
  );

  const tracked = documents
    .filter((d) => Boolean(d.confirmedExpiryDate))
    .sort((a, b) => a.confirmedExpiryDate.localeCompare(b.confirmedExpiryDate));

  let y = 126;
  if (tracked.length === 0) {
    pdf.setTextColor(114, 120, 139);
    pdf.setFontSize(11);
    pdf.text('No documents currently have a confirmed expiry date.', 40, y);
  } else {
    pdf.setFillColor(242, 244, 250);
    pdf.rect(40, y - 14, 515, 22, 'F');
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9.5);
    pdf.setTextColor(32, 36, 58);
    pdf.text('Document', 48, y);
    pdf.text('Category', 240, y);
    pdf.text('Expiry Date', 380, y);
    pdf.text('Status', 470, y);
    y += 22;

    pdf.setFont('helvetica', 'normal');
    for (const doc of tracked) {
      if (y > 780) {
        pdf.addPage();
        y = 50;
      }
      const exp = getExpiryStatus(doc.confirmedExpiryDate);
      pdf.setTextColor(32, 36, 58);
      pdf.text((doc.displayName || doc.originalFileName).slice(0, 34), 48, y);
      pdf.setTextColor(114, 120, 139);
      pdf.text((doc.category || '').slice(0, 22), 240, y);
      pdf.text(formatDate(doc.confirmedExpiryDate), 380, y);
      pdf.text((exp.shortLabel || exp.label).slice(0, 18), 470, y);
      pdf.setDrawColor(233, 234, 241);
      pdf.line(40, y + 7, 555, y + 7);
      y += 22;
    }
  }

  const stamp = new Date().toISOString().slice(0, 10);
  pdf.save(`lifevault-expiry-report-${stamp}.pdf`);
}
