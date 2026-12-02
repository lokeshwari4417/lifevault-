import { CATEGORIES } from '../utils/constants.js';
import { stripFileExtension } from '../utils/sanitize.js';

/**
 * Weighted local rule-based classification dictionary.
 * Each rule evaluates normalized OCR text + filename hints.
 * NOTE: Deterministic rule-based scoring, NOT machine learning.
 */
const CATEGORY_RULES = [
  {
    category: 'Identity Documents',
    subtypes: [
      { label: 'PAN Card', patterns: [/\bpermanent\s+account\s+number\b/i, /\bincome\s+tax\s+department\b/i, /\b[A-Z]{5}[0-9]{4}[A-Z]\b/] },
      { label: 'Aadhaar Card', patterns: [/\baadhaar\b/i, /\buidai\b/i, /\bunique\s+identification\b/i, /\b\d{4}\s\d{4}\s\d{4}\b/] },
      { label: 'Passport', patterns: [/\bpassport\b/i, /\brepublic\s+of\s+india\b/i, /\bnationality\b/i, /\bplace\s+of\s+issue\b/i] },
      { label: 'Driving Licence', patterns: [/\bdriving\s+licen[cs]e\b/i, /\bmotor\s+vehicles\b/i, /\btransport\s+department\b/i, /\bdl\s*no\b/i] },
      { label: 'Voter / National ID', patterns: [/\belection\s+commission\b/i, /\belector\b/i, /\bvoter\s+id\b/i, /\bepic\b/i] },
    ],
    keywords: [
      { term: /\bpermanent\s+account\s+number\b/i, weight: 5, label: 'permanent account number' },
      { term: /\bincome\s+tax\s+department\b/i, weight: 4, label: 'income tax department' },
      { term: /\baadhaar\b/i, weight: 5, label: 'aadhaar' },
      { term: /\buidai\b/i, weight: 5, label: 'uidai' },
      { term: /\bpassport\b/i, weight: 5, label: 'passport' },
      { term: /\bdriving\s+licen[cs]e\b/i, weight: 5, label: 'driving licence' },
      { term: /\bdate\s+of\s+birth\b|\bdob\b/i, weight: 2, label: 'date of birth' },
      { term: /\bidentity\b|\bid\s+card\b/i, weight: 3, label: 'identity card' },
      { term: /\bnationality\b/i, weight: 2, label: 'nationality' },
      { term: /\bpan\b/i, weight: 3, label: 'pan' },
      { term: /\b[A-Z]{5}[0-9]{4}[A-Z]\b/, weight: 5, label: 'pan format' },
    ],
  },
  {
    category: 'Educational Documents',
    subtypes: [
      { label: 'Mark Sheet', patterns: [/\bmark\s*sheet\b/i, /\bstatement\s+of\s+marks\b/i, /\bgrade\s+card\b/i, /\bcgpa\b|\bsgpa\b/i] },
      { label: 'Degree Certificate', patterns: [/\bdegree\b/i, /\bbachelor\b|\bmaster\b/i, /\bconvocation\b/i] },
      { label: 'Academic Certificate', patterns: [/\buniversity\b/i, /\bexamination\b/i, /\bboard\s+of\s+secondary\b/i] },
    ],
    keywords: [
      { term: /\bmark\s*sheet\b|\bstatement\s+of\s+marks\b/i, weight: 5, label: 'marksheet' },
      { term: /\buniversity\b|\bcollege\b|\binstitute\b/i, weight: 4, label: 'university' },
      { term: /\bexamination\b|\bsemester\b|\btranscript\b/i, weight: 4, label: 'examination' },
      { term: /\bcertificate\b|\bdiploma\b|\bdegree\b/i, weight: 3, label: 'certificate' },
      { term: /\bcgpa\b|\bsgpa\b|\bpercentage\b|\bgrade\b/i, weight: 3, label: 'grades' },
      { term: /\broll\s+no\b|\bregister\s+number\b|\benrollment\b/i, weight: 3, label: 'roll number' },
      { term: /\bschool\b|\bboard\b/i, weight: 2, label: 'board' },
    ],
  },
  {
    category: 'Insurance Documents',
    subtypes: [
      { label: 'Health Insurance Policy', patterns: [/\bhealth\s+insurance\b/i, /\bmediclaim\b/i, /\bhospitalization\b/i] },
      { label: 'Life Insurance Policy', patterns: [/\blife\s+insurance\b/i, /\bsum\s+assured\b/i, /\bmaturity\b/i] },
      { label: 'Motor / General Policy', patterns: [/\binsurance\s+policy\b/i, /\bpolicy\s+number\b/i, /\bthird\s+party\b/i] },
    ],
    keywords: [
      { term: /\binsurance\s+policy\b|\binsurance\b/i, weight: 5, label: 'insurance' },
      { term: /\bpolicy\s+(no|number)\b/i, weight: 5, label: 'policy number' },
      { term: /\bpremium\b/i, weight: 4, label: 'premium' },
      { term: /\bsum\s+assured\b|\bcoverage\b|\binsured\b/i, weight: 4, label: 'coverage' },
      { term: /\bnominee\b|\bclaim\b|\bunderwriter\b/i, weight: 3, label: 'nominee' },
      { term: /\brenewal\s+date\b/i, weight: 3, label: 'renewal date' },
    ],
  },
  {
    category: 'Financial Documents',
    subtypes: [
      { label: 'Bank Statement', patterns: [/\bbank\s+statement\b/i, /\baccount\s+statement\b/i, /\bopening\s+balance\b|\bclosing\s+balance\b/i] },
      { label: 'Tax Return / Form 16', patterns: [/\bform\s*16\b/i, /\btax\s+return\b/i, /\bassessment\s+year\b/i, /\btds\b/i] },
      { label: 'Investment / Loan Statement', patterns: [/\bmutual\s+fund\b/i, /\bdemat\b/i, /\bloan\s+account\b/i] },
    ],
    keywords: [
      { term: /\bbank\s+statement\b|\baccount\s+statement\b/i, weight: 5, label: 'bank statement' },
      { term: /\bifsc\b|\bswift\b|\bbranch\s+code\b/i, weight: 4, label: 'ifsc' },
      { term: /\baccount\s+(no|number)\b/i, weight: 4, label: 'account number' },
      { term: /\bopening\s+balance\b|\bclosing\s+balance\b|\bavailable\s+balance\b/i, weight: 4, label: 'balance' },
      { term: /\bdebit\b|\bcredit\b|\btransaction\b/i, weight: 2, label: 'transaction' },
      { term: /\bform\s*16\b|\btax\s+deducted\b|\bassessment\s+year\b/i, weight: 4, label: 'tax' },
    ],
  },
  {
    category: 'Medical Documents',
    subtypes: [
      { label: 'Medical Lab Report', patterns: [/\blab\s+report\b|\bdiagnostic\b|\bpathology\b|\bhemoglobin\b/i] },
      { label: 'Prescription / Consultation', patterns: [/\bprescription\b|\bdiagnosis\b|\btablet\b|\bpatient\s+name\b/i] },
      { label: 'Discharge Summary', patterns: [/\bdischarge\s+summary\b|\badmission\s+date\b|\bhospital\b/i] },
    ],
    keywords: [
      { term: /\bhospital\b|\bclinic\b|\bmedical\s+center\b/i, weight: 4, label: 'hospital' },
      { term: /\bpatient\b|\bdiagnosis\b|\bsymptoms\b/i, weight: 4, label: 'diagnosis' },
      { term: /\bprescription\b|\bdoctor\b|\bdr\.\b|\bphysician\b/i, weight: 4, label: 'prescription' },
      { term: /\bpathology\b|\bhematology\b|\bblood\s+test\b|\blaboratory\b/i, weight: 5, label: 'laboratory' },
      { term: /\bdischarge\s+summary\b|\bvaccination\b|\bimmunization\b/i, weight: 4, label: 'medical record' },
      { term: /\bmg\b|\bdosage\b|\breference\s+range\b/i, weight: 3, label: 'dosage' },
    ],
  },
  {
    category: 'Property Documents',
    subtypes: [
      { label: 'Rental / Lease Agreement', patterns: [/\blease\s+agreement\b|\brent\s+agreement\b|\btenancy\b/i] },
      { label: 'Sale Deed / Title', patterns: [/\bsale\s+deed\b|\bconveyance\b|\bregistration\s+deed\b/i] },
      { label: 'Property Tax Receipt', patterns: [/\bproperty\s+tax\b|\bmunicipal\b|\bkhata\b/i] },
    ],
    keywords: [
      { term: /\bproperty\b|\breal\s+estate\b|\bplot\s+no\b|\bsurvey\s+no\b/i, weight: 4, label: 'property' },
      { term: /\bsale\s+deed\b|\btitle\s+deed\b|\bsub-registrar\b/i, weight: 5, label: 'sale deed' },
      { term: /\brent\s+agreement\b|\blease\s+agreement\b|\blandlord\b|\btenant\b/i, weight: 5, label: 'lease agreement' },
      { term: /\bmortgage\b|\bencumbrance\b|\bstamp\s+duty\b/i, weight: 4, label: 'stamp duty' },
      { term: /\bsq\.?\s*ft\b|\bpremises\b|\bpossession\b/i, weight: 2, label: 'premises' },
    ],
  },
  {
    category: 'Employment Documents',
    subtypes: [
      { label: 'Offer / Appointment Letter', patterns: [/\boffer\s+letter\b|\bappointment\s+letter\b|\bcompensation\b/i] },
      { label: 'Payslip / Salary Slip', patterns: [/\bpayslip\b|\bsalary\s+slip\b|\bnet\s+pay\b|\bbasic\s+salary\b/i] },
      { label: 'Experience / Relieving Letter', patterns: [/\bexperience\s+letter\b|\brelieving\s+letter\b|\bemployment\s+certificate\b/i] },
    ],
    keywords: [
      { term: /\bpayslip\b|\bsalary\s+slip\b|\bnet\s+pay\b/i, weight: 5, label: 'payslip' },
      { term: /\boffer\s+letter\b|\bappointment\s+letter\b/i, weight: 5, label: 'offer letter' },
      { term: /\bexperience\s+letter\b|\brelieving\s+letter\b/i, weight: 5, label: 'experience letter' },
      { term: /\bemployee\s+(id|code|name)\b|\bdesignation\b|\bdepartment\b/i, weight: 3, label: 'employee' },
      { term: /\bhr\b|\bhuman\s+resources\b|\bprobation\b|\bctc\b/i, weight: 3, label: 'human resources' },
      { term: /\bprovident\s+fund\b|\bepf\b|\buan\b/i, weight: 4, label: 'provident fund' },
    ],
  },
  {
    category: 'Bills & Receipts',
    subtypes: [
      { label: 'Tax Invoice / GST Bill', patterns: [/\btax\s+invoice\b|\bgstin\b|\binvoice\s+(no|number)\b/i] },
      { label: 'Utility Bill', patterns: [/\belectricity\s+bill\b|\bwater\s+bill\b|\bbroadband\b|\bgas\s+bill\b/i] },
      { label: 'Payment Receipt', patterns: [/\breceipt\b|\bpaid\s+amount\b|\bwarranty\b/i] },
    ],
    keywords: [
      { term: /\binvoice\b|\btax\s+invoice\b/i, weight: 5, label: 'invoice' },
      { term: /\breceipt\b|\bpayment\s+receipt\b/i, weight: 4, label: 'receipt' },
      { term: /\bgst\b|\bgstin\b|\bcgst\b|\bsgst\b|\bvat\b/i, weight: 4, label: 'gst/tax' },
      { term: /\bsubtotal\b|\bgrand\s+total\b|\btotal\s+amount\b|\bamount\s+due\b/i, weight: 4, label: 'total amount' },
      { term: /\belectricity\b|\bbilling\s+period\b|\bmeter\s+no\b|\bconsumer\s+no\b/i, weight: 4, label: 'utility bill' },
      { term: /\bbill\b|\bqty\b|\bunit\s+price\b/i, weight: 2, label: 'bill' },
    ],
  },
];

/**
 * Classify a document locally using weighted keyword and pattern rules.
 * Returns category, confidence (0-100), matched keywords, subtype label, and suggested title.
 */
export function classifyDocument({ text = '', fileName = '' }) {
  const cleanName = stripFileExtension(fileName);
  const combinedText = `${cleanName}\n${text || ''}`;

  const scores = [];
  for (const rule of CATEGORY_RULES) {
    let score = 0;
    const matchedKeywords = [];

    for (const kw of rule.keywords) {
      if (kw.term.test(combinedText)) {
        score += kw.weight;
        matchedKeywords.push(kw.label);
      }
    }

    let detectedSubtype = null;
    for (const sub of rule.subtypes) {
      if (sub.patterns.some((p) => p.test(combinedText))) {
        detectedSubtype = sub.label;
        score += 2;
        break;
      }
    }

    scores.push({
      category: rule.category,
      score,
      matchedKeywords,
      detectedSubtype,
    });
  }

  scores.sort((a, b) => b.score - a.score);
  const top = scores[0];
  const second = scores[1];

  if (!top || top.score < 3) {
    return {
      category: 'Other Documents',
      confidence: 0,
      matchedKeywords: [],
      detectedSubtype: null,
      suggestedTitle: cleanName || 'Untitled Document',
      method: 'Local Rule-Based Keyword Matching',
      allScores: scores,
    };
  }

  // Deterministic confidence calculation based on rule score and separation from runner-up
  const margin = top.score - (second?.score || 0);
  const rawConfidence = Math.min(98, Math.round(45 + top.score * 3.5 + margin * 2.5));

  const suggestedTitle =
    top.detectedSubtype && cleanName
      ? `${top.detectedSubtype} — ${cleanName}`
      : top.detectedSubtype || cleanName || 'Untitled Document';

  return {
    category: CATEGORIES.includes(top.category) ? top.category : 'Other Documents',
    confidence: rawConfidence,
    matchedKeywords: top.matchedKeywords.slice(0, 8),
    detectedSubtype: top.detectedSubtype,
    suggestedTitle: suggestedTitle.slice(0, 120),
    method: 'Local Rule-Based Keyword Matching',
    allScores: scores.filter((s) => s.score > 0),
  };
}
