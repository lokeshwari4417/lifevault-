# LifeVault — Smart Personal Document Organizer & Privacy-First Browser Vault

## 1. Project Overview
**LifeVault** is a privacy-focused, client-side personal document organizer and digital vault built with React and Vite. Users can upload, preview, organize, OCR-scan, search, monitor expiry dates, detect exact duplicate files, view analytics, and back up important personal documents directly inside their web browser without relying on cloud databases, backend servers, or external AI APIs.

---

## 2. Problem Statement
Important personal documents—such as identity cards, educational mark sheets, insurance policies, medical records, bank statements, and warranty bills—are frequently scattered across device folders, messaging apps, and email attachments. Uploading sensitive personal files to third-party cloud services creates privacy concerns, while manual folder sorting makes searching text, tracking renewal dates, and finding duplicate files difficult.

---

## 3. Objectives
- Provide a unified, browser-local personal document locker with zero external document uploads.
- Extract readable text locally from images and PDFs using **Tesseract.js** and **PDF.js**.
- Categorize documents deterministically using local rule-based keyword/pattern scoring with manual override support.
- Detect expiry/renewal dates separately from birth or issue dates and surface in-app renewal alerts.
- Identify exact duplicate files using Web Crypto API **SHA-256** hashing.
- Enable portable local backup/restore packages and privacy-safe PDF/CSV reporting.

---

## 4. Main Features
- **Editorial Dashboard**: Live statistics derived from IndexedDB (`Total Documents`, `Storage Used`, `Expiring Soon`, `Expired Documents`, `Categories`, `Duplicate Documents`), clickable 9-category gallery, recent documents, expiry overview, category distribution chart, quick actions, and local activity feed.
- **Pinterest-Inspired Document Gallery**: Responsive masonry grid and table list views, persistent Pin/Favourite support, multi-criteria filtering, sorting, bulk category move/export/delete, image zoom/rotate preview, and multi-page PDF.js preview.
- **Smart Upload Pipeline**: Multi-file drag-and-drop with extension, MIME, size (25 MB limit), and magic-byte validation, pre-save SHA-256 duplicate warnings, live processing progress, and metadata review/override before saving.
- **Dedicated OCR Scanner**: Extract text from JPG, PNG, and multi-page PDFs (text-layer extraction + Tesseract.js OCR fallback for scanned PDFs), preview zoom & page navigation, manual text editing, copy, retry, and IndexedDB persistence.
- **Smart Search**: Instant local search across document titles, categories, extracted OCR text, keywords, file types, and dates with highlighted match snippets and filters.
- **Expiry Calendar & In-App Reminders**: Monthly interactive calendar, event details side panel, status summaries (`Expired`, `Within 7 Days`, `Within 30 Days`, `Within 90 Days`, `Valid`, `No Expiry`), and reminder date editor.
- **SHA-256 Duplicate Finder**: Side-by-side comparison cards for exact byte-identical files with View, Download, and confirmed copy deletion.
- **Analytics & Privacy-Safe Reports**: Dynamic Chart.js visualizations and PDF/CSV exports (Document Inventory, Category Summary, Expiry Report) that exclude raw OCR text by default.
- **Backup, Restore & Settings**: Export/validate/restore portable JSON vault packages (`Merge` or `Replace`), persistent UI preferences in LocalStorage, full local vault wipe, and an isolated in-memory **Demo Mode**.

---

## 5. Technologies Used
- **Frontend**: React 19, Vite 8, JavaScript (ES Modules), HTML5, CSS3
- **OCR & PDF**: `tesseract.js` (`^7.0.0`), `pdfjs-dist` (`^6.5.438`)
- **Visualization & Export**: `chart.js` (`^4.6.2`), `jspdf` (`^4.2.1`)
- **Cryptography & Browser APIs**: Web Crypto API (`SHA-256`), Browser File API, Blob/Object URL API
- **Storage**: `IndexedDB` (documents, Blobs, metadata, activities) & `localStorage` (UI preferences)
- **Icons & Tooling**: `lucide-react` (`^1.86.0`), `oxlint`, Node built-in test runner (`node --test`)

---

## 6. Application Architecture
LifeVault follows a modular client-side layered architecture:
- **UI Layer (`src/pages/`, `src/components/`)**: Lazy-loaded page modules and reusable UI primitives (`Modal`, `ConfirmDialog`, `ToastContainer`, `StatCard`, `SkeletonLoader`, `ErrorBoundary`).
- **State & Hooks Layer (`src/hooks/`)**: `useVault` (reactive IndexedDB state + derived analytics + isolated Demo Mode), `useSettings` (LocalStorage preferences), `useNotifications` (toast alerts), and `useObjectUrl` (automatic Blob URL revocation).
- **Domain Services Layer (`src/services/`)**: Pure local services for storage (`db.js`), pipeline orchestration (`documentService.js`), PDF parsing (`pdfService.js`), OCR (`ocrService.js`), rule-based classification (`classificationService.js`), contextual date extraction (`dateExtractionService.js`), hashing (`duplicateService.js`), search (`searchService.js`), extractive summarization (`summaryService.js`), PDF/CSV reporting (`exportService.js`), and backup/restore (`backupService.js`).

---

## 7. Project Folder Structure
```text
d:\LIFEVAULT
├── index.html
├── package.json
├── vercel.json
├── vite.config.js
├── public/
│   └── favicon.svg
├── src/
│   ├── App.jsx
│   ├── main.jsx
│   ├── components/
│   │   ├── analytics/
│   │   ├── common/
│   │   ├── dashboard/
│   │   ├── documents/
│   │   ├── layout/
│   │   └── search/
│   ├── hooks/
│   ├── pages/
│   ├── services/
│   ├── styles/
│   └── utils/
└── tests/
    └── services.test.mjs
```

---

## 8. Installation & Local Execution Instructions
```bash
# 1. Install dependencies
npm install

# 2. Run unit tests for core services
npm test

# 3. Run linter
npm run lint

# 4. Start local development server
npm run dev

# 5. Build and preview production bundle locally
npm run build
npm run preview
```

---

## 9. OCR & Document Processing Workflow
1. **Validation**: Uploaded files are checked for supported extension (`.pdf`, `.jpg`, `.jpeg`, `.png`), MIME type, non-zero size (<= 25 MB), and file magic-byte headers.
2. **Hashing & Thumbnails**: The Web Crypto API computes a `SHA-256` digest for duplicate checking; image thumbnails or PDF page-1 previews are generated via Canvas.
3. **Text Extraction**:
   - **Images**: Sent directly to a local `Tesseract.js` Web Worker (`eng`).
   - **PDFs**: `PDF.js` first checks for an embedded selectable text layer. If fewer than 40 alphanumeric characters are found (scanned PDF), pages are rendered to Canvas (up to 10 pages) and passed to `Tesseract.js`.
4. **Rule-Based Classification & Date Extraction**: Weighted keyword/pattern rules propose one of 9 categories with a confidence score, while line-scoped regex rules distinguish Date of Birth / Issue Date from Expiry / Renewal Date.
5. **User Confirmation**: Users review and override any suggested field before saving the Blob and metadata to `IndexedDB`.

---

## 10. Local Storage Explanation
- **IndexedDB (`lifevault_db`)**: Stores document file Blobs, thumbnails, SHA-256 hashes, OCR text, categories, expiry dates, and activity logs across three object stores (`documents`, `settings`, `activities`).
- **LocalStorage (`lifevault_preferences_v1`)**: Stores lightweight UI preferences (default view, font scale, sidebar state, animations toggle, owner label).
- **Origin-Specific Scope**: Browser storage is tied to a specific origin (e.g., `http://localhost:5173` vs `https://your-app.vercel.app`). Documents stored on localhost do not automatically appear on a deployed domain or another browser/device. Use **Settings → Storage & Backup** to export and restore `.json` vault packages across origins.

---

## 11. Privacy & Security Considerations
- **No External Document Uploads**: Files, OCR text, hashes, and metadata stay inside the browser; no backend or external AI APIs are used.
- **Safe Handling**: User metadata is sanitized, React JSX prevents unsafe HTML injection, Blob Object URLs are revoked on cleanup, OCR text is never logged to the console, and PDF/CSV reports omit raw OCR text by default.
- **Unencrypted Storage Notice**: Browser IndexedDB is **not encrypted by default**. Anyone with access to your unlocked device and browser profile could inspect local site data. Clearing browser site data removes local files unless backed up.
- **Not Official Verification**: LifeVault is a personal organizer and does not verify legal or government document authenticity.

---

## 12. Vercel Deployment Instructions
1. Push the repository to GitHub.
2. Log in to [Vercel](https://vercel.com/) and choose **Add New → Project**.
3. Import your GitHub repository.
4. Use these settings (no environment variables are required):
   - **Root Directory**: `.` (repository root)
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
5. `vercel.json` is preconfigured with SPA rewrites (`/(.*) -> /index.html`). Click **Deploy**.

---

## 13. Limitations
- **No Cloud Sync or Cross-Device Sync**: Data exists only in the browser origin where it was uploaded unless manually transferred via JSON backup.
- **In-App Reminders Only**: Expiry notifications appear inside the web app when opened; background email, SMS, or push alerts are not supported without a backend.
- **Exact Duplicate Matching Only**: Duplicate detection compares exact file bytes (`SHA-256`), not visual similarity across re-compressed images.
- **First-Time OCR Language Fetch**: On the very first OCR run, `Tesseract.js` downloads its `eng` traineddata from CDN (cached by the browser thereafter), while `PDF.js` runs completely from bundled local worker assets.

---

## 14. Future Enhancements
- Optional client-side passphrase encryption (Web Crypto AES-GCM) for stored Blobs and exported backup packages.
- Multi-language OCR packs selectable per scan.
- Perceptual hashing for visually similar image detection.
