import React, { useEffect, useRef, useState } from 'react';
import {
  UploadCloud,
  FileText,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Trash2,
  RotateCcw,
  Save,
  CopyCheck,
  XCircle,
} from 'lucide-react';
import Button from '../components/common/Button.jsx';
import Badge from '../components/common/Badge.jsx';
import { CATEGORIES, MAX_FILE_SIZE_BYTES } from '../utils/constants.js';
import { formatBytes, formatDate, getShortFileType } from '../utils/formatters.js';
import { isValidIsoDateString, validateUploadFile } from '../utils/validation.js';
import { analyzeFileLocally } from '../services/documentService.js';
import { findMatchingDocumentsByHash } from '../services/duplicateService.js';

export default function Upload({
  documents,
  preferences,
  demoMode,
  onSaveAnalyzedDocument,
  onNavigate,
  notify,
}) {
  const [queue, setQueue] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);
  const cancelledIdsRef = useRef(new Set());
  const previewUrlsRef = useRef(new Map());

  useEffect(() => {
    const urls = previewUrlsRef.current;
    return () => {
      for (const url of urls.values()) {
        URL.revokeObjectURL(url);
      }
      urls.clear();
    };
  }, []);

  const updateItem = (id, patch) => {
    setQueue((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const processQueueItem = async (itemId, file) => {
    cancelledIdsRef.current.delete(itemId);
    updateItem(itemId, {
      status: 'processing',
      progress: 4,
      stage: 'Starting local analysis...',
      error: null,
    });

    try {
      const analyzed = await analyzeFileLocally(file, {
        runOcr: preferences.autoRunOcrOnUpload !== false,
        onProgress: ({ stage, progress }) => {
          if (cancelledIdsRef.current.has(itemId)) return;
          updateItem(itemId, { stage, progress });
        },
      });

      if (cancelledIdsRef.current.has(itemId)) return;

      const matchingExisting = findMatchingDocumentsByHash(
        analyzed.sha256Hash,
        documents
      );

      updateItem(itemId, {
        status: 'ready',
        progress: 100,
        stage: 'Ready for review & confirmation',
        analyzed,
        duplicateMatches: matchingExisting,
        draft: {
          displayName: analyzed.displayName,
          category:
            analyzed.classificationConfidence > 0
              ? analyzed.category
              : preferences.defaultCategory || 'Other Documents',
          keywordsText: (analyzed.keywords || []).join(', '),
          confirmedExpiryDate: analyzed.confirmedExpiryDate || '',
          ocrText: analyzed.ocrText || '',
          notes: '',
        },
      });
    } catch (err) {
      if (cancelledIdsRef.current.has(itemId)) return;
      updateItem(itemId, {
        status: 'error',
        progress: 0,
        stage: 'Processing failed',
        error: err?.message || 'Unable to process this file.',
      });
    }
  };

  const handleFilesSelected = async (fileList) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    const newItems = [];
    for (const file of files) {
      const id = `q_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const validation = await validateUploadFile(file);
      let objectPreviewUrl = null;
      if (validation.valid && file.type.startsWith('image/')) {
        objectPreviewUrl = URL.createObjectURL(file);
        previewUrlsRef.current.set(id, objectPreviewUrl);
      }

      newItems.push({
        id,
        file,
        fileName: file.name,
        fileSize: file.size,
        fileType: getShortFileType(file.type, file.name),
        objectPreviewUrl,
        validated: validation.valid,
        status: validation.valid ? 'queued' : 'error',
        progress: 0,
        stage: validation.valid ? 'Queued' : 'Validation failed',
        error: validation.valid ? null : validation.error,
        analyzed: null,
        duplicateMatches: [],
        draft: null,
      });
    }

    setQueue((prev) => [...prev, ...newItems]);

    // Process valid items sequentially so browser memory stays smooth on multipage PDFs
    for (const item of newItems) {
      if (item.status === 'queued' && !cancelledIdsRef.current.has(item.id)) {
        await processQueueItem(item.id, item.file);
      }
    }
  };

  const handleCancelOrRemove = (itemId) => {
    cancelledIdsRef.current.add(itemId);
    const url = previewUrlsRef.current.get(itemId);
    if (url) {
      URL.revokeObjectURL(url);
      previewUrlsRef.current.delete(itemId);
    }
    setQueue((prev) => prev.filter((item) => item.id !== itemId));
  };

  const updateDraft = (itemId, field, value) => {
    setQueue((prev) =>
      prev.map((item) =>
        item.id === itemId && item.draft
          ? { ...item, draft: { ...item.draft, [field]: value } }
          : item
      )
    );
  };

  const handleSaveItem = async (item) => {
    if (demoMode) {
      notify?.('Please exit Demo Mode before saving uploaded files to your real vault.', 'warning');
      return;
    }
    if (!item.analyzed || !item.draft) return;

    if (!item.draft.displayName.trim()) {
      notify?.('Please provide a document title before saving.', 'error');
      return;
    }

    if (
      item.draft.confirmedExpiryDate &&
      !isValidIsoDateString(item.draft.confirmedExpiryDate)
    ) {
      notify?.('Please enter a valid expiry date or clear it.', 'error');
      return;
    }

    updateItem(item.id, { status: 'saving' });
    try {
      await onSaveAnalyzedDocument(item.analyzed, {
        displayName: item.draft.displayName,
        category: item.draft.category,
        keywords: item.draft.keywordsText,
        confirmedExpiryDate: item.draft.confirmedExpiryDate,
        ocrText: item.draft.ocrText,
        notes: item.draft.notes,
        userConfirmed: true,
      });
      notify?.(`Saved "${item.draft.displayName}" to your local vault.`, 'success');
      handleCancelOrRemove(item.id);
    } catch (err) {
      updateItem(item.id, { status: 'ready' });
      notify?.(err?.message || 'Failed to save document to IndexedDB.', 'error');
    }
  };

  const readyItems = queue.filter((q) => q.status === 'ready');

  const handleSaveAllReady = async () => {
    for (const item of readyItems) {
      await handleSaveItem(item);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div className="lv-page-header">
        <div>
          <h2 className="page-heading">Smart Document Upload</h2>
          <p className="lv-page-subtitle">
            Drop PDF, JPG, JPEG, or PNG files (up to {formatBytes(MAX_FILE_SIZE_BYTES)} each). All OCR, SHA-256 hashing, and categorization run locally.
          </p>
        </div>

        {readyItems.length > 1 && (
          <Button variant="sage" onClick={handleSaveAllReady}>
            <Save size={16} />
            Save All Ready ({readyItems.length})
          </Button>
        )}
      </div>

      {demoMode && (
        <div className="lv-alert lv-alert-warning">
          <AlertTriangle size={18} />
          <span>
            You are currently in <strong>Demo Mode</strong>. You can test file analysis here,
            and exit Demo Mode anytime to save directly into your real IndexedDB vault.
          </span>
        </div>
      )}

      {/* Drag & Drop Zone */}
      <div
        className={`lv-dropzone ${isDragging ? 'is-dragging' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleFilesSelected(e.dataTransfer.files);
        }}
        onClick={() => fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          onChange={(e) => {
            handleFilesSelected(e.target.files);
            e.target.value = '';
          }}
          style={{ display: 'none' }}
        />

        <div
          style={{
            width: 72,
            height: 72,
            borderRadius: 22,
            background: 'linear-gradient(135deg, var(--purple-soft) 0%, var(--peach-soft) 100%)',
            color: 'var(--purple-deep)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 16,
          }}
        >
          <UploadCloud size={32} />
        </div>
        <h3 className="section-heading" style={{ marginBottom: 8 }}>
          Drag & drop your documents here
        </h3>
        <p className="supporting-text" style={{ marginBottom: 14 }}>
          Select multiple files at once • Processed 100% locally in your browser without cloud uploads
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 20 }}>
          <Badge variant="lavender">PDF, JPG, JPEG, PNG</Badge>
          <Badge variant="peach">Max {formatBytes(MAX_FILE_SIZE_BYTES)} per file</Badge>
          <Badge variant="sage">Auto OCR & SHA-256</Badge>
        </div>
        <Button
          variant="primary"
          size="lg"
          onClick={(e) => {
            e.stopPropagation();
            fileInputRef.current?.click();
          }}
        >
          Browse Files
        </Button>
      </div>

      {/* Upload Queue */}
      {queue.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 className="section-heading">Processing Queue ({queue.length})</h3>
            <Button variant="ghost" size="sm" onClick={() => onNavigate('documents')}>
              Go to My Documents
            </Button>
          </div>

          {queue.map((item) => (
            <div key={item.id} className="lv-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Queue Header */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1 }}>
                  <div
                    style={{
                      width: 54,
                      height: 54,
                      borderRadius: 12,
                      background: 'var(--bg-primary)',
                      border: '1px solid var(--border-color)',
                      overflow: 'hidden',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {item.analyzed?.thumbnailDataUrl || item.objectPreviewUrl ? (
                      <img
                        src={item.analyzed?.thumbnailDataUrl || item.objectPreviewUrl}
                        alt={item.fileName}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : item.fileType === 'PDF' ? (
                      <FileText size={24} style={{ color: 'var(--purple-primary)' }} />
                    ) : (
                      <ImageIcon size={24} style={{ color: 'var(--sage-deep)' }} />
                    )}
                  </div>

                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 15.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {item.fileName}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
                      <Badge variant="neutral">{item.fileType}</Badge>
                      <span className="caption-text">{formatBytes(item.fileSize)}</span>
                      {item.status === 'processing' && <Badge variant="purple">Processing {item.progress}%</Badge>}
                      {item.status === 'ready' && <Badge variant="success">Analyzed — Review & Save</Badge>}
                      {item.status === 'error' && <Badge variant="danger">Error</Badge>}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8 }}>
                  {item.status === 'error' && item.validated && item.file && item.fileSize > 0 && item.fileSize <= MAX_FILE_SIZE_BYTES && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => processQueueItem(item.id, item.file)}
                    >
                      <RotateCcw size={14} />
                      Retry
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="danger-soft"
                    onClick={() => handleCancelOrRemove(item.id)}
                  >
                    {item.status === 'processing' || item.status === 'queued' ? (
                      <>
                        <XCircle size={14} />
                        Cancel
                      </>
                    ) : (
                      <>
                        <Trash2 size={14} />
                        Remove
                      </>
                    )}
                  </Button>
                </div>
              </div>

              {/* Progress Bar */}
              {(item.status === 'processing' || item.status === 'queued') && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
                    <span className="supporting-text">{item.stage}</span>
                    <strong>{item.progress}%</strong>
                  </div>
                  <div className="lv-progress-track">
                    <div className="lv-progress-fill" style={{ width: `${item.progress}%` }} />
                  </div>
                </div>
              )}

              {/* Error Message */}
              {item.status === 'error' && item.error && (
                <div className="lv-alert lv-alert-danger">
                  <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>{item.error}</span>
                </div>
              )}

              {/* Ready Review & Suggestion Overrides */}
              {item.status === 'ready' && item.analyzed && item.draft && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingTop: 12, borderTop: '1px solid var(--border-color)' }}>
                  {/* Duplicate Warning */}
                  {item.duplicateMatches.length > 0 && (
                    <div className="lv-alert lv-alert-warning">
                      <CopyCheck size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                      <div style={{ fontSize: 13.5 }}>
                        <strong>Exact SHA-256 Duplicate Detected:</strong> This file matches{' '}
                        <strong>"{item.duplicateMatches[0].displayName}"</strong> already stored in your vault.
                        You can remove this upload or save it anyway if intentional.
                      </div>
                    </div>
                  )}

                  {/* OCR Quality / Date Verification Warnings */}
                  {item.analyzed.ocrWarning && (
                    <div className="lv-alert lv-alert-info">
                      <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                      <span style={{ fontSize: 13.5 }}>{item.analyzed.ocrWarning}</span>
                    </div>
                  )}

                  {item.analyzed.needsDateVerification && !item.draft.confirmedExpiryDate && (
                    <div className="lv-alert lv-alert-warning">
                      <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                      <span style={{ fontSize: 13.5 }}>
                        Date extraction found uncertain date(s). Please verify below whether this document has an expiry date.
                      </span>
                    </div>
                  )}

                  {/* Classification Confidence Info */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <Badge variant="purple">
                      Rule-Based Match: {item.analyzed.category} ({item.analyzed.classificationConfidence}% confidence)
                    </Badge>
                    <Badge variant="teal">{item.analyzed.ocrMethod}</Badge>
                    <span className="caption-text">
                      Review and override any suggested field below before saving.
                    </span>
                  </div>

                  {/* Editable Suggestion Fields */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
                    <div className="lv-field">
                      <label className="lv-label">Suggested Document Title</label>
                      <input
                        className="lv-input"
                        value={item.draft.displayName}
                        onChange={(e) => updateDraft(item.id, 'displayName', e.target.value)}
                      />
                    </div>

                    <div className="lv-field">
                      <label className="lv-label">Category (Manual Override)</label>
                      <select
                        className="lv-select"
                        value={item.draft.category}
                        onChange={(e) => updateDraft(item.id, 'category', e.target.value)}
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="lv-field">
                      <label className="lv-label">Confirmed Expiry Date (Optional)</label>
                      <input
                        type="date"
                        className="lv-input"
                        value={item.draft.confirmedExpiryDate}
                        onChange={(e) => updateDraft(item.id, 'confirmedExpiryDate', e.target.value)}
                      />
                    </div>

                    <div className="lv-field">
                      <label className="lv-label">Keywords</label>
                      <input
                        className="lv-input"
                        value={item.draft.keywordsText}
                        onChange={(e) => updateDraft(item.id, 'keywordsText', e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Detected Dates Chips */}
                  {item.analyzed.detectedDates?.length > 0 && (
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                      <span className="caption-text" style={{ fontWeight: 700 }}>Detected Dates:</span>
                      {item.analyzed.detectedDates.map((d, idx) => (
                        <Button
                          key={`${d.isoDate}_${idx}`}
                          size="sm"
                          variant={item.draft.confirmedExpiryDate === d.isoDate ? 'primary' : 'secondary'}
                          onClick={() => updateDraft(item.id, 'confirmedExpiryDate', d.isoDate)}
                          title={d.context}
                        >
                          {formatDate(d.isoDate)} — {d.label}
                        </Button>
                      ))}
                    </div>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                    <Button variant="primary" onClick={() => handleSaveItem(item)}>
                      <CheckCircle2 size={16} />
                      Confirm & Save to Vault
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
