import React, { useState } from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';
import AppLayout from './components/layout/AppLayout.jsx';
import ToastContainer from './components/common/ToastContainer.jsx';
import LoadingSpinner from './components/common/LoadingSpinner.jsx';
import Button from './components/common/Button.jsx';
import DocumentPreviewModal from './components/documents/DocumentPreviewModal.jsx';
import DocumentEditModal from './components/documents/DocumentEditModal.jsx';

import Dashboard from './pages/Dashboard.jsx';
import Documents from './pages/Documents.jsx';
import Upload from './pages/Upload.jsx';
import OCRScanner from './pages/OCRScanner.jsx';
import SmartSearch from './pages/SmartSearch.jsx';
import ExpiryCalendar from './pages/ExpiryCalendar.jsx';
import DuplicateFinder from './pages/DuplicateFinder.jsx';
import Analytics from './pages/Analytics.jsx';
import Settings from './pages/Settings.jsx';

import { useNotifications } from './hooks/useNotifications.js';
import { useSettings } from './hooks/useSettings.js';
import { useVault } from './hooks/useVault.js';

export default function App() {
  const [activePage, setActivePage] = useState('dashboard');
  const [globalQuery, setGlobalQuery] = useState('');
  const [ocrSelectedDocId, setOcrSelectedDocId] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [editingDoc, setEditingDoc] = useState(null);

  const { toasts, notify, removeToast } = useNotifications();
  const { preferences, updatePreference, resetPreferences } = useSettings();
  const vault = useVault(notify);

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

  const renderPage = () => {
    if (vault.loading) {
      return <LoadingSpinner label="Opening local IndexedDB vault..." />;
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
            onNavigate={setActivePage}
            onPreviewDocument={(doc) => setPreviewDoc(doc)}
          />
        );

      case 'documents':
        return (
          <Documents
            documents={vault.documents}
            preferences={preferences}
            onNavigate={setActivePage}
            onPreviewDocument={(doc) => setPreviewDoc(doc)}
            onEditDocument={(doc) => setEditingDoc(doc)}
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
            onPreviewDocument={(doc) => setPreviewDoc(doc)}
          />
        );

      case 'calendar':
        return (
          <ExpiryCalendar
            documents={vault.documents}
            stats={vault.stats}
            onUpdateDocument={vault.updateDocument}
            onPreviewDocument={(doc) => setPreviewDoc(doc)}
            onEditDocument={(doc) => setEditingDoc(doc)}
            notify={notify}
          />
        );

      case 'duplicates':
        return (
          <DuplicateFinder
            duplicateGroups={vault.duplicateGroups}
            stats={vault.stats}
            onPreviewDocument={(doc) => setPreviewDoc(doc)}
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
        onNavigate={setActivePage}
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
        {renderPage()}
      </AppLayout>

      <DocumentPreviewModal
        key={previewDoc?.id || 'preview-closed'}
        doc={previewDoc}
        isOpen={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        onEdit={(doc) => setEditingDoc(doc)}
        onOpenInOcr={handleOpenInOcr}
        notify={notify}
      />

      <DocumentEditModal
        key={editingDoc?.id || 'edit-closed'}
        doc={editingDoc}
        isOpen={Boolean(editingDoc)}
        onClose={() => setEditingDoc(null)}
        onSave={async (id, updates) => {
          await vault.updateDocument(id, updates);
          notify('Document metadata updated in IndexedDB.', 'success');
        }}
      />

      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </>
  );
}
