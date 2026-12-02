import { computeSha256 } from '../services/duplicateService.js';

function addDaysIso(daysOffset) {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function createSampleDocumentCanvasBlob(title, subtitle, lines, accent = '#7655D9') {
  return new Promise((resolve) => {
    const canvas = document.createElement('canvas');
    canvas.width = 760;
    canvas.height = 500;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, canvas.width, 76);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(title, 32, 46);

    ctx.fillStyle = '#20243A';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(subtitle, 32, 120);

    ctx.strokeStyle = '#E9EAF1';
    ctx.beginPath();
    ctx.moveTo(32, 138);
    ctx.lineTo(728, 138);
    ctx.stroke();

    ctx.fillStyle = '#474D66';
    ctx.font = '15px monospace';
    lines.forEach((line, idx) => {
      ctx.fillText(line, 32, 178 + idx * 32);
    });

    ctx.fillStyle = '#9398AA';
    ctx.font = '12px sans-serif';
    ctx.fillText('LifeVault Sample Demo Document (Generated Locally — Not Real Personal Data)', 32, 468);

    canvas.toBlob((blob) => {
      resolve({
        blob,
        thumb: canvas.toDataURL('image/png'),
      });
    }, 'image/png');
  });
}

/**
 * Generates isolated in-memory demo documents (never mixed into real user IndexedDB records).
 */
export async function generateIsolatedDemoVault() {
  const now = Date.now();
  const specs = [
    {
      id: 'demo_passport',
      originalFileName: 'passport_sample_scan.png',
      displayName: 'Passport — Demo Sample',
      category: 'Identity Documents',
      confidence: 94,
      keywords: ['passport', 'nationality', 'date of birth', 'identity'],
      confirmedExpiryDate: addDaysIso(24),
      ocrText:
        'REPUBLIC OF INDIA PASSPORT\nName: Demo Citizen\nDate of Birth: 15/05/1995\nDate of Issue: 10/08/2016\nDate of Expiry: ' +
        addDaysIso(24) +
        '\nNationality: INDIAN\nPlace of Issue: BENGALURU',
      detectedDates: [
        { isoDate: '1995-05-15', rawText: '15/05/1995', role: 'birth', label: 'Date of Birth', confidence: 85, context: 'Date of Birth: 15/05/1995' },
        { isoDate: '2016-08-10', rawText: '10/08/2016', role: 'issue', label: 'Issue Date', confidence: 85, context: 'Date of Issue: 10/08/2016' },
        { isoDate: addDaysIso(24), rawText: addDaysIso(24), role: 'expiry', label: 'Detected Expiry (Date of Expiry)', confidence: 90, context: `Date of Expiry: ${addDaysIso(24)}` },
      ],
      accent: '#9675D4',
      pinned: true,
      daysAgo: 2,
    },
    {
      id: 'demo_insurance',
      originalFileName: 'health_insurance_policy.png',
      displayName: 'Health Insurance Policy — Family Cover',
      category: 'Insurance Documents',
      confidence: 92,
      keywords: ['insurance', 'policy number', 'premium', 'coverage', 'renewal date'],
      confirmedExpiryDate: addDaysIso(5),
      ocrText:
        'HEALTHCARE SHIELD INSURANCE POLICY\nPolicy Number: POL-884210-HV\nInsured Member: Demo User\nAnnual Premium: Rs. 14,500\nSum Assured: Rs. 5,00,000\nRenewal Date: ' +
        addDaysIso(5) +
        '\nCashless hospitalization covered across network hospitals.',
      detectedDates: [
        { isoDate: addDaysIso(5), rawText: addDaysIso(5), role: 'expiry', label: 'Detected Expiry (Renewal Date)', confidence: 90, context: `Renewal Date: ${addDaysIso(5)}` },
      ],
      accent: '#E6A34B',
      pinned: true,
      daysAgo: 6,
    },
    {
      id: 'demo_driving',
      originalFileName: 'driving_licence_front.png',
      displayName: 'Driving Licence — Expired Sample',
      category: 'Identity Documents',
      confidence: 89,
      keywords: ['driving licence', 'motor vehicles', 'validity'],
      confirmedExpiryDate: addDaysIso(-12),
      ocrText:
        'TRANSPORT DEPARTMENT DRIVING LICENCE\nDL No: KA01-2015009912\nDate of Birth: 15/05/1995\nValid Until: ' +
        addDaysIso(-12) +
        '\nAuthorized Vehicle Class: LMV / MCWG',
      detectedDates: [
        { isoDate: '1995-05-15', rawText: '15/05/1995', role: 'birth', label: 'Date of Birth', confidence: 85, context: 'Date of Birth: 15/05/1995' },
        { isoDate: addDaysIso(-12), rawText: addDaysIso(-12), role: 'expiry', label: 'Detected Expiry (Valid Until)', confidence: 90, context: `Valid Until: ${addDaysIso(-12)}` },
      ],
      accent: '#D96A72',
      pinned: false,
      daysAgo: 14,
    },
    {
      id: 'demo_degree',
      originalFileName: 'university_marksheet_sem8.png',
      displayName: 'University Marksheet — Semester 8',
      category: 'Educational Documents',
      confidence: 95,
      keywords: ['marksheet', 'university', 'examination', 'grades'],
      confirmedExpiryDate: '',
      ocrText:
        'INSTITUTE OF TECHNOLOGY UNIVERSITY\nSTATEMENT OF MARKS - SEMESTER 8 EXAMINATION\nRegister Number: CS2022041\nCourse: B.E. Computer Science and Engineering\nCGPA: 9.14\nResult: First Class with Distinction',
      detectedDates: [],
      accent: '#91B9A8',
      pinned: false,
      daysAgo: 20,
    },
    {
      id: 'demo_bill',
      originalFileName: 'laptop_gst_invoice.png',
      displayName: 'Tax Invoice — Workstation Purchase',
      category: 'Bills & Receipts',
      confidence: 91,
      keywords: ['invoice', 'gst/tax', 'total amount', 'warranty'],
      confirmedExpiryDate: addDaysIso(180),
      ocrText:
        'TAX INVOICE & WARRANTY CERTIFICATE\nInvoice Number: INV-2026-9910\nGSTIN: 29ABCDE1234F1Z5\nItem: Developer Laptop Pro 14\nTotal Amount: Rs. 89,990\nWarranty Valid Until: ' +
        addDaysIso(180),
      detectedDates: [
        { isoDate: addDaysIso(180), rawText: addDaysIso(180), role: 'expiry', label: 'Detected Expiry (Valid Until)', confidence: 90, context: `Warranty Valid Until: ${addDaysIso(180)}` },
      ],
      accent: '#3D9C72',
      pinned: false,
      daysAgo: 28,
    },
  ];

  const demoDocs = [];
  for (const spec of specs) {
    const { blob, thumb } = await createSampleDocumentCanvasBlob(
      spec.displayName,
      `Category: ${spec.category}`,
      spec.ocrText.split('\n'),
      spec.accent
    );
    const sha256Hash = await computeSha256(blob);
    const ts = new Date(now - spec.daysAgo * 86400000).toISOString();

    demoDocs.push({
      id: spec.id,
      originalFileName: spec.originalFileName,
      displayName: spec.displayName,
      mimeType: 'image/png',
      fileSize: blob.size,
      fileBlob: blob,
      thumbnailDataUrl: thumb,
      sha256Hash,
      ocrText: spec.ocrText,
      ocrConfidence: 94,
      ocrMethod: 'Demo Sample Record',
      category: spec.category,
      classificationConfidence: spec.confidence,
      keywords: spec.keywords,
      detectedDates: spec.detectedDates,
      confirmedExpiryDate: spec.confirmedExpiryDate,
      notes: 'Demo mode sample record (isolated from real user IndexedDB vault).',
      pageCount: 1,
      uploadTimestamp: ts,
      lastModifiedTimestamp: ts,
      processingStatus: 'completed',
      userConfirmed: true,
      pinned: Boolean(spec.pinned),
      isDemo: true,
    });
  }

  // Add an intentional exact duplicate of the invoice to demonstrate Duplicate Finder in Demo Mode
  const invoiceDoc = demoDocs[4];
  demoDocs.push({
    ...invoiceDoc,
    id: 'demo_bill_duplicate',
    originalFileName: 'laptop_gst_invoice_copy.png',
    displayName: 'Tax Invoice — Duplicate Copy',
    uploadTimestamp: new Date(now - 5 * 86400000).toISOString(),
    lastModifiedTimestamp: new Date(now - 5 * 86400000).toISOString(),
  });

  const demoActivities = [
    {
      id: 'demo_act_1',
      type: 'upload',
      message: 'Demo Mode activated with 6 isolated sample documents',
      documentName: 'Demo Vault',
      timestamp: new Date().toISOString(),
    },
    {
      id: 'demo_act_2',
      type: 'edit',
      message: 'Verified renewal date on Health Insurance Policy',
      documentName: 'Health Insurance Policy — Family Cover',
      timestamp: new Date(now - 3600000).toISOString(),
    },
  ];

  return { documents: demoDocs, activities: demoActivities };
}
