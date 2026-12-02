import test from 'node:test';
import assert from 'node:assert/strict';

import { classifyDocument } from '../src/services/classificationService.js';
import { extractDatesFromText, getExpiryStatus } from '../src/services/dateExtractionService.js';
import { generateDocumentSummary, INSUFFICIENT_SUMMARY_TEXT } from '../src/services/summaryService.js';
import { searchDocuments } from '../src/services/searchService.js';
import { computeSha256, buildDuplicateGroups } from '../src/services/duplicateService.js';
import { sanitizeText, sanitizeKeywords } from '../src/utils/sanitize.js';
import { validateUploadFile, isValidIsoDateString } from '../src/utils/validation.js';
import { parseAndValidateBackupFile } from '../src/services/backupService.js';
import { CATEGORIES, CATEGORY_META } from '../src/utils/constants.js';
import { jsPDF } from 'jspdf';
import * as pdfjsLegacy from 'pdfjs-dist/legacy/build/pdf.mjs';

test('classificationService identifies all major categories accurately', () => {
  assert.equal(
    classifyDocument({ text: 'INCOME TAX DEPARTMENT Permanent Account Number ABCDE1234F', fileName: 'scan1.png' }).category,
    'Identity Documents'
  );
  assert.equal(
    classifyDocument({ text: 'Anna University Statement of Marks Examination Semester 6 CGPA 8.9', fileName: 'doc.pdf' }).category,
    'Educational Documents'
  );
  assert.equal(
    classifyDocument({ text: 'HDFC Bank Statement Account Number 123456 IFSC HDFC0000123 Opening Balance', fileName: 'stmt.pdf' }).category,
    'Financial Documents'
  );
  assert.equal(
    classifyDocument({ text: 'Health Insurance Policy Policy Number POL9912 Premium Rs 12000 Sum Assured', fileName: 'pol.pdf' }).category,
    'Insurance Documents'
  );
  assert.equal(
    classifyDocument({ text: 'Apollo Hospital Patient Name Diagnosis Blood Test Hemoglobin Lab Report', fileName: 'rep.pdf' }).category,
    'Medical Documents'
  );
  assert.equal(
    classifyDocument({ text: 'Rental Lease Agreement between Landlord and Tenant for Premises', fileName: 'lease.pdf' }).category,
    'Property Documents'
  );
  assert.equal(
    classifyDocument({ text: 'Monthly Payslip Employee ID EMP402 Basic Salary Net Pay Human Resources', fileName: 'pay.pdf' }).category,
    'Employment Documents'
  );
  assert.equal(
    classifyDocument({ text: 'Tax Invoice GSTIN 29ABCDE1234F1Z5 Subtotal Grand Total Amount Receipt', fileName: 'bill.pdf' }).category,
    'Bills & Receipts'
  );
  const unknown = classifyDocument({ text: 'Random unrelated short note', fileName: 'note.png' });
  assert.equal(unknown.category, 'Other Documents');
  assert.equal(unknown.confidence, 0);
});

test('dateExtractionService separates DOB and Issue Date from Expiry Date and ignores invalid dates', () => {
  const sample = `
    REPUBLIC OF INDIA PASSPORT
    Date of Birth: 15/05/1995
    Date of Issue: 10/08/2018
    Date of Expiry: 09/08/2028
    Invalid noise: 31/02/2025
  `;
  const res = extractDatesFromText(sample);
  assert.equal(res.suggestedExpiryDate, '2028-08-09');
  const birth = res.detectedDates.find((d) => d.isoDate === '1995-05-15');
  const issue = res.detectedDates.find((d) => d.isoDate === '2018-08-10');
  const invalid = res.detectedDates.find((d) => d.rawText === '31/02/2025');
  assert.equal(birth?.role, 'birth');
  assert.equal(issue?.role, 'issue');
  assert.equal(invalid, undefined);
});

test('getExpiryStatus classifies expired, 7d, 30d, 90d, valid, and missing', () => {
  const addDays = (offset) => {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  assert.equal(getExpiryStatus('').code, 'none');
  assert.equal(getExpiryStatus('2025-99-99').code, 'none');
  assert.equal(getExpiryStatus(addDays(-3)).code, 'expired');
  assert.equal(getExpiryStatus(addDays(3)).code, 'expiring_7');
  assert.equal(getExpiryStatus(addDays(15)).code, 'expiring_30');
  assert.equal(getExpiryStatus(addDays(60)).code, 'expiring_90');
  assert.equal(getExpiryStatus(addDays(150)).code, 'valid');
});

test('summaryService handles insufficient text honestly and summarizes longer text', () => {
  const emptyRes = generateDocumentSummary({ displayName: 'Blank', category: 'Other Documents', ocrText: 'hi' });
  assert.equal(emptyRes.hasEnoughText, false);
  assert.equal(emptyRes.summaryText, INSUFFICIENT_SUMMARY_TEXT);

  const richRes = generateDocumentSummary({
    displayName: 'Health Policy',
    category: 'Insurance Documents',
    ocrText:
      'Healthcare Shield Policy Number POL-884210 covers family hospitalization across partner clinics. Annual premium payment of Rs 14500 is due before renewal date 2027-01-15. Cashless claim support is included for all listed members.',
  });
  assert.equal(richRes.hasEnoughText, true);
  assert.ok(richRes.summaryText.length > 30);
  assert.ok(richRes.detectedIdentifiers.includes('Policy / Reference Number Detected'));
});

test('searchDocuments finds matches across name, category, OCR text, keywords, dates, and dateFilter', () => {
  const todayIso = new Date().toISOString();
  const oldIso = new Date(Date.now() - 120 * 86400000).toISOString();
  const docs = [
    {
      id: '1',
      displayName: 'Passport Scan',
      originalFileName: 'passport.png',
      mimeType: 'image/png',
      category: 'Identity Documents',
      keywords: ['travel', 'international'],
      confirmedExpiryDate: '2029-11-20',
      detectedDates: [],
      uploadTimestamp: todayIso,
      ocrText: 'Republic of India Passport Holder Demo User',
    },
    {
      id: '2',
      displayName: 'Electric Utility Bill',
      originalFileName: 'bill.pdf',
      mimeType: 'application/pdf',
      category: 'Bills & Receipts',
      keywords: ['bescom'],
      confirmedExpiryDate: '',
      detectedDates: [],
      uploadTimestamp: oldIso,
      ocrText: 'Monthly electricity charges Rs 1420 paid online',
    },
  ];

  assert.equal(searchDocuments(docs, 'Passport').length, 1);
  assert.equal(searchDocuments(docs, 'electricity').length, 1);
  assert.equal(searchDocuments(docs, '2029-11-20').length, 1);
  assert.equal(searchDocuments(docs, 'international').length, 1);
  assert.equal(searchDocuments(docs, 'nonexistent_xyz').length, 0);
  assert.equal(searchDocuments(docs, '', { fileType: 'PDF' }).length, 1);
  assert.equal(searchDocuments(docs, '', { dateFilter: '30d' }).length, 1);
  assert.equal(searchDocuments(docs, '', { dateFilter: '90d' }).length, 1);
});

test('CATEGORY_META defines warm palette metadata for every category', () => {
  for (const cat of CATEGORIES) {
    assert.ok(CATEGORY_META[cat], `Missing CATEGORY_META for ${cat}`);
    assert.ok(CATEGORY_META[cat].shortLabel);
    assert.ok(CATEGORY_META[cat].color);
    assert.ok(CATEGORY_META[cat].softBg);
  }
});

test('duplicateService detects identical SHA-256 blobs even with different filenames', async () => {
  const bytes = new TextEncoder().encode('%PDF-1.4 identical-content-sample');
  const blob1 = new Blob([bytes], { type: 'application/pdf' });
  const blob2 = new Blob([bytes], { type: 'application/pdf' });
  const blob3 = new Blob([new TextEncoder().encode('different-bytes')], { type: 'application/pdf' });

  const hash1 = await computeSha256(blob1);
  const hash2 = await computeSha256(blob2);
  const hash3 = await computeSha256(blob3);

  assert.equal(hash1, hash2);
  assert.notEqual(hash1, hash3);

  const groups = buildDuplicateGroups([
    { id: 'a', originalFileName: 'doc1.pdf', fileSize: 100, sha256Hash: hash1, uploadTimestamp: '2026-01-01T00:00:00Z' },
    { id: 'b', originalFileName: 'renamed_doc1.pdf', fileSize: 100, sha256Hash: hash2, uploadTimestamp: '2026-01-02T00:00:00Z' },
    { id: 'c', originalFileName: 'unique.pdf', fileSize: 50, sha256Hash: hash3, uploadTimestamp: '2026-01-03T00:00:00Z' },
  ]);

  assert.equal(groups.length, 1);
  assert.equal(groups[0].original.id, 'a');
  assert.equal(groups[0].duplicates.length, 1);
  assert.equal(groups[0].wastedBytes, 100);
});

test('validation and sanitization enforce file rules and safe metadata', async () => {
  assert.equal(sanitizeText('  <script>alert(1)</script>  Passport  '), 'scriptalert(1)/script Passport');
  assert.deepEqual(sanitizeKeywords('ID, Passport, id,  '), ['id', 'passport']);
  assert.equal(isValidIsoDateString('2026-02-29'), false);
  assert.equal(isValidIsoDateString('2024-02-29'), true);

  const badExt = new File(['hello'], 'malware.exe', { type: 'application/x-msdownload' });
  const resExt = await validateUploadFile(badExt);
  assert.equal(resExt.valid, false);

  const emptyPdf = new File([], 'empty.pdf', { type: 'application/pdf' });
  const resEmpty = await validateUploadFile(emptyPdf);
  assert.equal(resEmpty.valid, false);

  const fakePdf = new File(['NOT_A_PDF'], 'fake.pdf', { type: 'application/pdf' });
  const resFake = await validateUploadFile(fakePdf);
  assert.equal(resFake.valid, false);

  const validPng = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])], 'ok.png', {
    type: 'image/png',
  });
  const resValid = await validateUploadFile(validPng);
  assert.equal(resValid.valid, true);
});

test('backupService rejects invalid backup files and accepts valid backup packages', async () => {
  const badExt = new File(['{}'], 'backup.txt', { type: 'text/plain' });
  await assert.rejects(() => parseAndValidateBackupFile(badExt), /Invalid backup file format/);

  const badJson = new File(['{not-json'], 'backup.json', { type: 'application/json' });
  await assert.rejects(() => parseAndValidateBackupFile(badJson), /invalid JSON/);

  const wrongFormat = new File([JSON.stringify({ format: 'other', version: 1, documents: [] })], 'wrong.json', {
    type: 'application/json',
  });
  await assert.rejects(() => parseAndValidateBackupFile(wrongFormat), /not a valid LifeVault backup/);

  const validBackup = new File(
    [
      JSON.stringify({
        format: 'lifevault-backup',
        version: 1,
        exportedAt: '2026-12-02T00:00:00Z',
        documents: [
          {
            id: 'doc_1',
            originalFileName: 'sample.png',
            fileBase64: 'AAAA',
          },
        ],
        activities: [],
        settings: [],
      }),
    ],
    'lifevault-backup.json',
    { type: 'application/json' }
  );
  const parsed = await parseAndValidateBackupFile(validBackup);
  assert.equal(parsed.documentCount, 1);
  assert.equal(parsed.documents[0].id, 'doc_1');
});

test('pdfjs-dist v6 PDFDocumentProxy lacks .destroy() and safe cleanup via loadingTask.destroy() succeeds on a real PDF', async () => {
  // Generate a real multi-page PDF in memory using jsPDF
  const doc = new jsPDF();
  doc.text('LifeVault Insurance Policy Number POL-778899', 20, 20);
  doc.text('Renewal Date: 2028-12-31', 20, 35);
  doc.addPage();
  doc.text('Page 2 Coverage Details', 20, 20);
  const pdfArrayBuffer = doc.output('arraybuffer');

  // Verify validateUploadFile accepts the real PDF
  const pdfFile = new File([pdfArrayBuffer], 'policy.pdf', { type: 'application/pdf' });
  const validation = await validateUploadFile(pdfFile);
  assert.equal(validation.valid, true);

  // Load via pdfjs-dist v6.5.438
  const loadingTask = pdfjsLegacy.getDocument({
    data: new Uint8Array(pdfArrayBuffer),
    isEvalSupported: false,
    disableFontFace: true,
  });
  const pdfDoc = await loadingTask.promise;

  assert.equal(pdfDoc.numPages, 2);
  // Confirm the exact root cause: PDFDocumentProxy has no .destroy(), while loadingTask does
  assert.equal(typeof pdfDoc.destroy, 'undefined');
  assert.equal(typeof pdfDoc.cleanup, 'function');
  assert.equal(typeof pdfDoc.loadingTask?.destroy, 'function');

  // Extract text from both pages
  const pageTexts = [];
  for (let i = 1; i <= pdfDoc.numPages; i++) {
    const page = await pdfDoc.getPage(i);
    const content = await page.getTextContent();
    pageTexts.push(content.items.map((item) => item.str || '').join(' '));
    page.cleanup();
  }
  const combined = pageTexts.join('\n');
  assert.match(combined, /POL-778899/);
  assert.match(combined, /Page 2 Coverage Details/);

  // Perform the exact safe cleanup used in pdfService.destroyPdfDocument
  await pdfDoc.cleanup();
  await pdfDoc.loadingTask.destroy();
  assert.equal(loadingTask.destroyed, true);
});
