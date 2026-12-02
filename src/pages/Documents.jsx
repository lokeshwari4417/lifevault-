import React, { useEffect, useMemo, useState } from 'react';
import {
  FolderLock,
  LayoutGrid,
  List,
  Plus,
  Trash2,
  Download,
  FolderInput,
  Search,
  X,
} from 'lucide-react';
import Button from '../components/common/Button.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import DocumentCard from '../components/documents/DocumentCard.jsx';
import DocumentTable from '../components/documents/DocumentTable.jsx';
import { CATEGORIES } from '../utils/constants.js';
import { getShortFileType } from '../utils/formatters.js';
import { getExpiryStatus } from '../services/dateExtractionService.js';
import { downloadOriginalDocument } from '../services/documentService.js';
import { exportInventoryCsv } from '../services/exportService.js';

export default function Documents({
  documents,
  preferences,
  onNavigate,
  onPreviewDocument,
  onEditDocument,
  onDeleteDocument,
  onBulkDelete,
  onBulkMoveCategory,
  notify,
}) {
  const [viewMode, setViewMode] = useState(preferences.defaultView || 'cards');
  const [filterText, setFilterText] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [fileTypeFilter, setFileTypeFilter] = useState('all');
  const [expiryFilter, setExpiryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkCategory, setBulkCategory] = useState(CATEGORIES[0]);
  const [deleteTarget, setDeleteTarget] = useState(null); // single doc or 'bulk'
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setViewMode(preferences.defaultView || 'cards');
  }, [preferences.defaultView]);

  // Keep selectedIds valid if docs are deleted
  useEffect(() => {
    const validSet = new Set(documents.map((d) => d.id));
    setSelectedIds((prev) => prev.filter((id) => validSet.has(id)));
  }, [documents]);

  const filteredDocuments = useMemo(() => {
    const now = Date.now();
    const q = filterText.trim().toLowerCase();

    const list = documents.filter((doc) => {
      if (q) {
        const hay = `${doc.displayName} ${doc.originalFileName} ${doc.category} ${(doc.keywords || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      if (categoryFilter !== 'all' && doc.category !== categoryFilter) return false;

      const shortType = getShortFileType(doc.mimeType, doc.originalFileName);
      if (fileTypeFilter !== 'all' && shortType !== fileTypeFilter) return false;

      const exp = getExpiryStatus(doc.confirmedExpiryDate);
      if (expiryFilter === 'expired' && exp.code !== 'expired') return false;
      if (expiryFilter === 'soon' && exp.code !== 'expiring_7' && exp.code !== 'expiring_30') return false;
      if (expiryFilter === 'valid' && exp.code !== 'valid' && exp.code !== 'expiring_90') return false;
      if (expiryFilter === 'none' && exp.code !== 'none') return false;

      if (statusFilter === 'confirmed' && !doc.userConfirmed) return false;
      if (statusFilter === 'unconfirmed' && doc.userConfirmed) return false;

      if (dateFilter !== 'all') {
        const uploadedMs = new Date(doc.uploadTimestamp).getTime();
        const ageDays = (now - uploadedMs) / 86400000;
        if (dateFilter === '7d' && ageDays > 7) return false;
        if (dateFilter === '30d' && ageDays > 30) return false;
        if (dateFilter === '90d' && ageDays > 90) return false;
      }

      return true;
    });

    list.sort((a, b) => {
      switch (sortBy) {
        case 'oldest':
          return new Date(a.uploadTimestamp) - new Date(b.uploadTimestamp);
        case 'name_asc':
          return (a.displayName || '').localeCompare(b.displayName || '');
        case 'name_desc':
          return (b.displayName || '').localeCompare(a.displayName || '');
        case 'size_desc':
          return (b.fileSize || 0) - (a.fileSize || 0);
        case 'expiry_asc': {
          if (!a.confirmedExpiryDate && !b.confirmedExpiryDate) return 0;
          if (!a.confirmedExpiryDate) return 1;
          if (!b.confirmedExpiryDate) return -1;
          return a.confirmedExpiryDate.localeCompare(b.confirmedExpiryDate);
        }
        case 'newest':
        default:
          return new Date(b.uploadTimestamp) - new Date(a.uploadTimestamp);
      }
    });

    return list;
  }, [
    documents,
    filterText,
    categoryFilter,
    fileTypeFilter,
    expiryFilter,
    statusFilter,
    dateFilter,
    sortBy,
  ]);

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    const visibleIds = filteredDocuments.map((d) => d.id);
    const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleCopyText = async (doc) => {
    if (!doc.ocrText) {
      notify?.('No extracted OCR text available for this document yet.', 'warning');
      return;
    }
    try {
      await navigator.clipboard.writeText(doc.ocrText);
      notify?.(`Copied text from "${doc.displayName}".`, 'success');
    } catch {
      notify?.('Clipboard copy failed.', 'error');
    }
  };

  const handleDownload = (doc) => {
    try {
      downloadOriginalDocument(doc);
      notify?.(`Downloaded "${doc.originalFileName}".`, 'success');
    } catch (err) {
      notify?.(err.message, 'error');
    }
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    try {
      if (deleteTarget === 'bulk') {
        await onBulkDelete(selectedIds);
        notify?.(`Deleted ${selectedIds.length} selected document(s).`, 'success');
        setSelectedIds([]);
      } else if (deleteTarget) {
        await onDeleteDocument(deleteTarget.id);
        notify?.(`Deleted "${deleteTarget.displayName}".`, 'success');
      }
      setDeleteTarget(null);
    } catch (err) {
      notify?.(err?.message || 'Delete failed.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleBulkMove = async () => {
    try {
      await onBulkMoveCategory(selectedIds, bulkCategory);
      notify?.(`Moved ${selectedIds.length} document(s) to ${bulkCategory}.`, 'success');
      setSelectedIds([]);
    } catch (err) {
      notify?.(err?.message || 'Bulk category update failed.', 'error');
    }
  };

  const handleBulkExport = () => {
    const selectedDocs = documents.filter((d) => selectedIds.includes(d.id));
    exportInventoryCsv(selectedDocs);
    notify?.(`Exported CSV metadata for ${selectedDocs.length} selected document(s).`, 'success');
  };

  const resetFilters = () => {
    setFilterText('');
    setCategoryFilter('all');
    setFileTypeFilter('all');
    setExpiryFilter('all');
    setStatusFilter('all');
    setDateFilter('all');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="lv-page-header">
        <div>
          <h2 className="page-heading">My Document Vault</h2>
          <p className="lv-page-subtitle">
            Manage, filter, sort, preview, and organize all locally stored documents.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ display: 'inline-flex', background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 10, padding: 3 }}>
            <button
              type="button"
              className={`lv-btn lv-btn-sm ${viewMode === 'cards' ? 'lv-btn-primary' : 'lv-btn-ghost'}`}
              onClick={() => setViewMode('cards')}
              aria-label="Card view"
            >
              <LayoutGrid size={15} />
              Cards
            </button>
            <button
              type="button"
              className={`lv-btn lv-btn-sm ${viewMode === 'table' ? 'lv-btn-primary' : 'lv-btn-ghost'}`}
              onClick={() => setViewMode('table')}
              aria-label="Table view"
            >
              <List size={15} />
              Table
            </button>
          </div>

          <Button variant="primary" onClick={() => onNavigate('upload')}>
            <Plus size={17} />
            Upload Documents
          </Button>
        </div>
      </div>

      {/* Filter & Sort Controls */}
      <div className="lv-card" style={{ padding: 18 }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
            gap: 12,
          }}
        >
          <div className="lv-input-with-icon">
            <Search size={16} className="lv-input-icon" />
            <input
              className="lv-input"
              placeholder="Filter by title or keyword..."
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
            />
          </div>

          <select
            className="lv-select"
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="all">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            className="lv-select"
            aria-label="Filter by file type"
            value={fileTypeFilter}
            onChange={(e) => setFileTypeFilter(e.target.value)}
          >
            <option value="all">All File Types</option>
            <option value="PDF">PDF</option>
            <option value="JPG">JPG / JPEG</option>
            <option value="PNG">PNG</option>
          </select>

          <select
            className="lv-select"
            aria-label="Filter by expiry status"
            value={expiryFilter}
            onChange={(e) => setExpiryFilter(e.target.value)}
          >
            <option value="all">All Expiry Statuses</option>
            <option value="expired">Expired</option>
            <option value="soon">Expiring Within 30 Days</option>
            <option value="valid">Valid</option>
            <option value="none">No Expiry Date</option>
          </select>

          <select
            className="lv-select"
            aria-label="Filter by upload date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          >
            <option value="all">Any Upload Date</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
          </select>

          <select
            className="lv-select"
            aria-label="Filter by confirmation status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Metadata Status</option>
            <option value="confirmed">User Confirmed</option>
            <option value="unconfirmed">Auto-Suggested</option>
          </select>

          <select
            className="lv-select"
            aria-label="Sort documents"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="newest">Sort: Newest First</option>
            <option value="oldest">Sort: Oldest First</option>
            <option value="name_asc">Sort: Name A–Z</option>
            <option value="name_desc">Sort: Name Z–A</option>
            <option value="size_desc">Sort: File Size</option>
            <option value="expiry_asc">Sort: Expiry Date</option>
          </select>
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div
          className="lv-card"
          style={{
            padding: '12px 18px',
            background: '#F4F1FD',
            borderColor: 'rgba(118, 85, 217, 0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <strong>{selectedIds.length} selected</strong>
            <Button size="sm" variant="ghost" onClick={() => setSelectedIds([])}>
              <X size={14} />
              Clear
            </Button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <select
              className="lv-select"
              value={bulkCategory}
              onChange={(e) => setBulkCategory(e.target.value)}
              style={{ width: 'auto', minHeight: 36, padding: '6px 12px' }}
              aria-label="Target bulk category"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <Button size="sm" variant="secondary" onClick={handleBulkMove}>
              <FolderInput size={14} />
              Move Category
            </Button>
            <Button size="sm" variant="secondary" onClick={handleBulkExport}>
              <Download size={14} />
              Export CSV
            </Button>
            <Button size="sm" variant="danger" onClick={() => setDeleteTarget('bulk')}>
              <Trash2 size={14} />
              Delete Selected
            </Button>
          </div>
        </div>
      )}

      {/* Results */}
      {documents.length === 0 ? (
        <EmptyState
          icon={FolderLock}
          title="Your Document Vault is Empty"
          description="Upload PDFs, JPG, JPEG, or PNG documents to store them securely inside your browser's IndexedDB storage."
          action={
            <Button variant="primary" onClick={() => onNavigate('upload')}>
              <Plus size={16} />
              Upload First Document
            </Button>
          }
        />
      ) : filteredDocuments.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No Documents Match Your Filters"
          description="Try clearing or adjusting your category, file type, date, or expiry filters."
          action={
            <Button variant="secondary" onClick={resetFilters}>
              Reset All Filters
            </Button>
          }
        />
      ) : viewMode === 'cards' ? (
        <div className="lv-docs-grid">
          {filteredDocuments.map((doc) => (
            <DocumentCard
              key={doc.id}
              doc={doc}
              selected={selectedIds.includes(doc.id)}
              onToggleSelect={toggleSelect}
              onPreview={onPreviewDocument}
              onEdit={onEditDocument}
              onDownload={handleDownload}
              onCopyText={handleCopyText}
              onDelete={(target) => setDeleteTarget(target)}
            />
          ))}
        </div>
      ) : (
        <DocumentTable
          documents={filteredDocuments}
          selectedIds={selectedIds}
          onToggleSelect={toggleSelect}
          onToggleSelectAll={toggleSelectAll}
          onPreview={onPreviewDocument}
          onEdit={onEditDocument}
          onDownload={handleDownload}
          onCopyText={handleCopyText}
          onDelete={(target) => setDeleteTarget(target)}
        />
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title={deleteTarget === 'bulk' ? 'Delete Selected Documents?' : 'Delete Document?'}
        message={
          deleteTarget === 'bulk'
            ? `Are you sure you want to permanently remove ${selectedIds.length} document(s) from local IndexedDB storage? This cannot be undone unless you have a backup.`
            : `Are you sure you want to permanently remove "${deleteTarget?.displayName}" from your local vault?`
        }
        confirmLabel="Delete Permanently"
      />
    </div>
  );
}
