import React, { Suspense, lazy, useState } from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';
import AppLayout from './components/layout/AppLayout.jsx';
import ToastContainer from './components/common/ToastContainer.jsx';
import SkeletonLoader from './components/common/SkeletonLoader.jsx';
import Button from './components/common/Button.jsx';
import Dashboard from './pages/Dashboard.jsx';

import { useNotifications } from './hooks/useNotifications.js';
import { useSettings } from './hooks/useSettings.js';
import { useVault } from './hooks/useVault.js';
import { downloadOriginalDocument } from './services/documentService.js';

const Documents = lazy(() => import('./pages/Documents.jsx'));
const Upload = lazy(() => import('./pages/Upload.jsx'));
const OCRScanner = lazy(() => import('./pages/OCRScanner.jsx'));
const SmartSearch = lazy(() => import('./pages/SmartSearch.jsx'));
const ExpiryCalendar = lazy(() => import('./pages/ExpiryCalendar.jsx'));
const DuplicateFinder = lazy(() => import('./pages/DuplicateFinder.jsx'));
const Analytics = lazy(() => import('./pages/Analytics.jsx'));
const Settings = lazy(() => import('./pages/Settings.jsx'));
const DocumentPreviewModal = lazy(() => import('./components/documents/DocumentPreviewModal.jsx'));
const DocumentEditModal = lazy(() => import('./components/documents/DocumentEditModal.jsx'));

export default function App() {
  const [activePage, setActivePage] = useState('dashboard');
  const [globalQuery, setGlobalQuery] = useState('');
  const [documentsCategoryFilter, setDocumentsCategoryFilter] = useState('all');
  const [ocrSelectedDocId, setOcrSelectedDocId] = useState(null);
  const [previewDocId, setPreviewDocId] = useState(null);
  const [editingDocId, setEditingDocId] = useState(null);

  const { toasts, notify, removeToast } = useNotifications();
  const { preferences, updatePreference, resetPreferences } = useSettings();
  const vault = useVault(notify);

  const previewDoc = vault.documents.find((d) => d.id === previewDocId) || null;
  const editingDoc = vault.documents.find((d) => d.id === editingDocId) || null;

  const handleGlobalSearchChange = (value) => {
    setGlobalQuery(value);
    if (value.trim() && activePage !== 'search') {
      setActivePage('search');
    }
  };

  const handleGlobalSearchSubmit = () => {
    setActivePage('search');
  };

  const handleOpenInOcr = (doc) => {
    setOcrSelectedDocId(doc.id);
    setActivePage('ocr');
  };

  const handleSelectCategoryFromDashboard = (category) => {
    setDocumentsCategoryFilter(category);
    setActivePage('documents');
  };

  const handleDownloadDoc = (doc) => {
    try {
      downloadOriginalDocument(doc);
      notify(`Downloaded "${doc.originalFileName}".`, 'success');
    } catch (err) {
      notify(err?.message || 'Unable to download file.', 'error');
    }
  };

  const renderPage = () => {
    if (vault.loading) {
      return <SkeletonLoader rows={4} />;
    }

    if (vault.dbError) {
      return (
        <div className="lv-card" style={{ maxWidth: 560, margin: '40px auto' }}>
          <div className="lv-alert lv-alert-danger" style={{ marginBottom: 16 }}>
            <AlertCircle size={20} style={{ flexShrink: 0 }} />
            <div>
              <strong>Local Storage Error:</strong> {vault.dbError}
            </div>
          </div>
          <Button variant="primary" onClick={vault.refreshVault}>
            <RotateCcw size={16} />
            Retry IndexedDB Connection
          </Button>
        </div>
      );
    }

    switch (activePage) {
      case 'dashboard':
        return (
          <Dashboard
            documents={vault.documents}
            activities={vault.activities}
            stats={vault.stats}
            expiryAlerts={vault.expiryAlerts}
            demoMode={vault.demoMode}
            onToggleDemoMode={vault.toggleDemoMode}
            onNavigate={(page) => {
              if (page === 'documents') setDocumentsCategoryFilter('all');
              setActivePage(page);
            }}
            onSelectCategory={handleSelectCategoryFromDashboard}
            onPreviewDocument={(doc) => setPreviewDocId(doc.id)}
            onEditDocument={(doc) => setEditingDocId(doc.id)}
            onTogglePinDocument={vault.togglePinDocument}
            onDownloadDocument={handleDownloadDoc}
          />
        );

      case 'documents':
        return (
          <Documents
            documents={vault.documents}
            preferences={preferences}
            categoryFilter={documentsCategoryFilter}
            onCategoryFilterChange={setDocumentsCategoryFilter}
            onNavigate={setActivePage}
            onPreviewDocument={(doc) => setPreviewDocId(doc.id)}
            onEditDocument={(doc) => setEditingDocId(doc.id)}
            onOpenInOcr={handleOpenInOcr}
            onTogglePinDocument={vault.togglePinDocument}
            onDeleteDocument={vault.deleteDocument}
            onBulkDelete={vault.bulkDelete}
            onBulkMoveCategory={vault.bulkMoveCategory}
            notify={notify}
          />
        );

      case 'upload':
        return (
          <Upload
            documents={vault.documents}
            preferences={preferences}
            demoMode={vault.demoMode}
            onSaveAnalyzedDocument={vault.saveDocument}
            onNavigate={setActivePage}
            notify={notify}
          />
        );

      case 'ocr':
        return (
          <OCRScanner
            documents={vault.documents}
            selectedDocId={ocrSelectedDocId}
            onSelectDocId={setOcrSelectedDocId}
            demoMode={vault.demoMode}
            onUpdateDocument={vault.updateDocument}
            onSaveAnalyzedDocument={vault.saveDocument}
            notify={notify}
          />
        );

      case 'search':
        return (
          <SmartSearch
            documents={vault.documents}
            query={globalQuery}
            onQueryChange={setGlobalQuery}
            onPreviewDocument={(doc) => setPreviewDocId(doc.id)}
          />
        );

      case 'calendar':
        return (
          <ExpiryCalendar
            documents={vault.documents}
            stats={vault.stats}
            onUpdateDocument={vault.updateDocument}
            onPreviewDocument={(doc) => setPreviewDocId(doc.id)}
            onEditDocument={(doc) => setEditingDocId(doc.id)}
            notify={notify}
          />
        );

      case 'duplicates':
        return (
          <DuplicateFinder
            duplicateGroups={vault.duplicateGroups}
            stats={vault.stats}
            onPreviewDocument={(doc) => setPreviewDocId(doc.id)}
            onDeleteDocument={vault.deleteDocument}
            notify={notify}
          />
        );

      case 'analytics':
        return (
          <Analytics
            documents={vault.documents}
            stats={vault.stats}
            onRecordActivity={vault.recordActivity}
            notify={notify}
          />
        );

      case 'settings':
        return (
          <Settings
            preferences={preferences}
            onUpdatePreference={updatePreference}
            onResetPreferences={resetPreferences}
            stats={vault.stats}
            realDocumentCount={vault.realDocumentCount}
            storageEstimate={vault.storageEstimate}
            demoMode={vault.demoMode}
            onToggleDemoMode={vault.toggleDemoMode}
            onRefreshVault={vault.refreshVault}
            onClearEntireVault={vault.clearEntireVault}
            notify={notify}
          />
        );

      default:
        return null;
    }
  };

  return (
    <>
      <AppLayout
        activePage={activePage}
        onNavigate={(page) => {
          if (page === 'documents' && activePage !== 'documents') {
            setDocumentsCategoryFilter('all');
          }
          setActivePage(page);
        }}
        globalQuery={globalQuery}
        onGlobalSearchChange={handleGlobalSearchChange}
        onGlobalSearchSubmit={handleGlobalSearchSubmit}
        preferences={preferences}
        onUpdatePreference={updatePreference}
        stats={vault.stats}
        storageEstimate={vault.storageEstimate}
        expiryAlerts={vault.expiryAlerts}
        demoMode={vault.demoMode}
        onToggleDemoMode={vault.toggleDemoMode}
      >
        <Suspense fallback={<SkeletonLoader rows={4} />}>
          {renderPage()}
        </Suspense>
      </AppLayout>

      <Suspense fallback={null}>
        {previewDoc && (
          <DocumentPreviewModal
            key={previewDoc.id}
            doc={previewDoc}
            isOpen
            onClose={() => setPreviewDocId(null)}
            onEdit={(doc) => setEditingDocId(doc.id)}
            onOpenInOcr={handleOpenInOcr}
            notify={notify}
          />
        )}

        {editingDoc && (
          <DocumentEditModal
            key={editingDoc.id}
            doc={editingDoc}
            isOpen
            onClose={() => setEditingDocId(null)}
            onSave={async (id, updates) => {
              await vault.updateDocument(id, updates);
              notify('Document metadata updated in IndexedDB.', 'success');
            }}
          />
        )}
      </Suspense>

      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </>
  );
}
