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

export const CATEGORY_COLORS = {
  'Identity Documents': '#7655D9',
  'Educational Documents': '#14B8A6',
  'Financial Documents': '#3B82F6',
  'Insurance Documents': '#F59E0B',
  'Medical Documents': '#EC4899',
  'Property Documents': '#8B5CF6',
  'Employment Documents': '#06B6D4',
  'Bills & Receipts': '#16A34A',
  'Other Documents': '#64748B',
};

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
