export const APP_NAME = 'LifeVault';
export const APP_VERSION = '1.0.0';
export const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB per file
export const MAX_OCR_PDF_PAGES = 10;

export const CATEGORIES = [
  'Identity Documents',
  'Educational Documents',
  'Financial Documents',
  'Insurance Documents',
  'Medical Documents',
  'Property Documents',
  'Employment Documents',
  'Bills & Receipts',
  'Other Documents',
];

export const CATEGORY_META = {
  'Identity Documents': {
    shortLabel: 'Identity',
    color: '#9675D4',
    softBg: '#F0E9FA',
    textColor: '#7653B6',
    icon: 'Fingerprint',
  },
  'Educational Documents': {
    shortLabel: 'Education',
    color: '#91B9A8',
    softBg: '#EEF6F2',
    textColor: '#3D9C72',
    icon: 'GraduationCap',
  },
  'Financial Documents': {
    shortLabel: 'Finance',
    color: '#F2BE91',
    softBg: '#FEF4EB',
    textColor: '#B86E2B',
    icon: 'Landmark',
  },
  'Insurance Documents': {
    shortLabel: 'Insurance',
    color: '#E6A34B',
    softBg: '#FDF4E6',
    textColor: '#A66518',
    icon: 'ShieldPlus',
  },
  'Medical Documents': {
    shortLabel: 'Medical',
    color: '#E9A0AD',
    softBg: '#FDF0F2',
    textColor: '#C45D6D',
    icon: 'HeartPulse',
  },
  'Property Documents': {
    shortLabel: 'Property',
    color: '#B79CE6',
    softBg: '#F5EFFB',
    textColor: '#7653B6',
    icon: 'Home',
  },
  'Employment Documents': {
    shortLabel: 'Employment',
    color: '#7653B6',
    softBg: '#EFE9F9',
    textColor: '#5B3D94',
    icon: 'Briefcase',
  },
  'Bills & Receipts': {
    shortLabel: 'Bills & Receipts',
    color: '#3D9C72',
    softBg: '#EAF5F0',
    textColor: '#2D7B59',
    icon: 'Receipt',
  },
  'Other Documents': {
    shortLabel: 'Others',
    color: '#A59FB0',
    softBg: '#F6F0EC',
    textColor: '#6D687A',
    icon: 'FolderOpen',
  },
};

export const CATEGORY_COLORS = Object.fromEntries(
  Object.entries(CATEGORY_META).map(([k, v]) => [k, v.color])
);

export const SUPPORTED_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
];

export const SUPPORTED_EXTENSIONS = ['.pdf', '.jpg', '.jpeg', '.png'];

export const DEFAULT_PREFERENCES = {
  defaultView: 'cards',
  defaultCategory: 'Other Documents',
  theme: 'light',
  fontSize: 'normal',
  sidebarCollapsed: false,
  animationsEnabled: true,
  autoRunOcrOnUpload: true,
  userDisplayName: 'Vault Owner',
};

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: 'LayoutDashboard' },
  { id: 'documents', label: 'My Documents', icon: 'FolderLock' },
  { id: 'upload', label: 'Upload Documents', icon: 'UploadCloud' },
  { id: 'ocr', label: 'OCR Scanner', icon: 'ScanText' },
  { id: 'search', label: 'Smart Search', icon: 'Search' },
  { id: 'calendar', label: 'Expiry Calendar', icon: 'CalendarClock' },
  { id: 'duplicates', label: 'Duplicate Finder', icon: 'CopyCheck' },
  { id: 'analytics', label: 'Analytics & Reports', icon: 'BarChart3' },
  { id: 'settings', label: 'Settings', icon: 'Settings' },
];
