import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ZoomIn,
  ZoomOut,
  RotateCw,
  Download,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileText,
  Sparkles,
  Calendar,
  AlertCircle,
  Edit3,
} from 'lucide-react';
import Modal from '../common/Modal.jsx';
import Button from '../common/Button.jsx';
import Badge from '../common/Badge.jsx';
import { useObjectUrl } from '../../hooks/useObjectUrl.js';
import { loadPdfDocument, renderPdfPageToCanvas } from '../../services/pdfService.js';
import { generateDocumentSummary } from '../../services/summaryService.js';
import { getExpiryStatus } from '../../services/dateExtractionService.js';
import {
  formatBytes,
  formatDate,
  formatDateTime,
  getCategoryBadgeClass,
  getShortFileType,
} from '../../utils/formatters.js';
import { downloadOriginalDocument } from '../../services/documentService.js';

export default function DocumentPreviewModal({
  doc,
  isOpen,
  onClose,
  onEdit,
  onOpenInOcr,
  notify,
}) {
  const [activeTab, setActiveTab] = useState('preview');
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);

  // PDF state
  const [pdfDoc, setPdfDoc] = useState(null);
  const [pdfPage, setPdfPage] = useState(1);
  const [pdfTotalPages, setPdfTotalPages] = useState(1);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState(null);
  const canvasRef = useRef(null);

  const isPdf = useMemo(() => {
    if (!doc) return false;
    return (
      doc.mimeType === 'application/pdf' ||
      (doc.originalFileName || '').toLowerCase().endsWith('.pdf')
    );
  }, [doc]);

  const objectUrl = useObjectUrl(isOpen && !isPdf ? doc?.fileBlob : null);

  useEffect(() => {
    setActiveTab('preview');
    setZoom(1);
    setRotation(0);
    setPdfPage(1);
    setPdfError(null);
  }, [doc?.id, isOpen]);

  // Load PDF when modal opens for a PDF document
  useEffect(() => {
    if (!isOpen || !doc || !isPdf || !(doc.fileBlob instanceof Blob)) {
      return undefined;
    }

    let cancelled = false;
    let loaded = null;
    setPdfLoading(true);
    setPdfError(null);

    loadPdfDocument(doc.fileBlob)
      .then((instance) => {
        if (cancelled) {
          instance.destroy().catch(() => {});
          return;
        }
        loaded = instance;
        setPdfDoc(instance);
        setPdfTotalPages(instance.numPages);
        setPdfPage(1);
      })
      .catch((err) => {
        if (!cancelled) {
          setPdfError(err?.message || 'Failed to render PDF preview.');
        }
      })
      .finally(() => {
        if (!cancelled) setPdfLoading(false);
      });

    return () => {
      cancelled = true;
      if (loaded) {
        loaded.destroy().catch(() => {});
      }
      setPdfDoc(null);
    };
  }, [isOpen, doc, isPdf]);

  // Render active PDF page when page or zoom changes
  useEffect(() => {
    if (!pdfDoc || !canvasRef.current || activeTab !== 'preview') return;
    let cancelled = false;

    renderPdfPageToCanvas(pdfDoc, pdfPage, 1.3 * zoom, canvasRef.current).catch((err) => {
      if (!cancelled) {
        setPdfError(err?.message || 'Failed to render PDF page.');
      }
    });

    return () => {
      cancelled = true;
    };
  }, [pdfDoc, pdfPage, zoom, activeTab]);

  const summary = useMemo(() => (doc ? generateDocumentSummary(doc) : null), [doc]);
  const expiryStatus = useMemo(
    () => (doc ? getExpiryStatus(doc.confirmedExpiryDate) : null),
    [doc]
  );

  if (!doc || !isOpen) return null;

  const handleCopySummary = async () => {
    if (!summary) return;
    const text = [
      `Title: ${summary.title}`,
      `Category: ${summary.category}`,
      `Keywords: ${summary.keywords.join(', ') || 'None'}`,
      `Summary: ${summary.summaryText}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      notify?.('Document summary copied to clipboard.', 'success');
    } catch {
      notify?.('Could not copy summary to clipboard.', 'error');
    }
  };

  const handleCopyOcr = async () => {
    try {
      await navigator.clipboard.writeText(doc.ocrText || '');
      notify?.('Extracted text copied to clipboard.', 'success');
    } catch {
      notify?.('Could not copy text to clipboard.', 'error');
    }
  };

  const handleDownload = () => {
    try {
      downloadOriginalDocument(doc);
      notify?.(`Downloading "${doc.originalFileName}".`, 'success');
    } catch (err) {
      notify?.(err.message, 'error');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={doc.displayName || doc.originalFileName}
      subtitle={`${doc.category} • ${getShortFileType(doc.mimeType, doc.originalFileName)} • ${formatBytes(doc.fileSize)}`}
      size="xl"
      footer={
        <>
          <Button variant="secondary" onClick={handleDownload}>
            <Download size={16} />
            Download Original
          </Button>
          {onOpenInOcr && (
            <Button
              variant="secondary"
              onClick={() => {
                onClose();
                onOpenInOcr(doc);
              }}
            >
              <FileText size={16} />
              Open in OCR Scanner
            </Button>
          )}
          {onEdit && (
            <Button
              variant="primary"
              onClick={() => {
                onClose();
                onEdit(doc);
              }}
            >
              <Edit3 size={16} />
              Edit Metadata
            </Button>
          )}
        </>
      }
    >
      {/* Tabs */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        <Button
          size="sm"
          variant={activeTab === 'preview' ? 'primary' : 'secondary'}
          onClick={() => setActiveTab('preview')}
        >
          Document Preview
        </Button>
        <Button
          size="sm"
          variant={activeTab === 'summary' ? 'primary' : 'secondary'}
          onClick={() => setActiveTab('summary')}
        >
          <Sparkles size={15} />
          Smart Summary & Dates
        </Button>
        <Button
          size="sm"
          variant={activeTab === 'ocr' ? 'primary' : 'secondary'}
          onClick={() => setActiveTab('ocr')}
        >
          <FileText size={15} />
          Extracted Text
        </Button>
      </div>

      {activeTab === 'preview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* Controls */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
              padding: '10px 14px',
              background: 'var(--bg-primary)',
              borderRadius: 12,
              border: '1px solid var(--border-color)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.2).toFixed(2))))}
                aria-label="Zoom out"
              >
                <ZoomOut size={15} />
              </Button>
              <span style={{ fontSize: 13.5, fontWeight: 600, minWidth: 52, textAlign: 'center' }}>
                {Math.round(zoom * 100)}%
              </span>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setZoom((z) => Math.min(2.6, Number((z + 0.2).toFixed(2))))}
                aria-label="Zoom in"
              >
                <ZoomIn size={15} />
              </Button>
              {!isPdf && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setRotation((r) => (r + 90) % 360)}
                  aria-label="Rotate image"
                >
                  <RotateCw size={15} />
                  Rotate
                </Button>
              )}
            </div>

            {isPdf && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={pdfPage <= 1 || pdfLoading}
                  onClick={() => setPdfPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft size={15} />
                  Prev
                </Button>
                <span style={{ fontSize: 13.5, fontWeight: 600 }}>
                  Page {pdfPage} of {pdfTotalPages}
                </span>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={pdfPage >= pdfTotalPages || pdfLoading}
                  onClick={() => setPdfPage((p) => Math.min(pdfTotalPages, p + 1))}
                >
                  Next
                  <ChevronRight size={15} />
                </Button>
              </div>
            )}
          </div>

          <div className="lv-preview-stage">
            {isPdf ? (
              pdfError ? (
                <div className="lv-alert lv-alert-danger">
                  <AlertCircle size={18} />
                  <span>{pdfError}</span>
                </div>
              ) : pdfLoading ? (
                <div className="supporting-text">Rendering PDF page locally...</div>
              ) : (
                <canvas
                  ref={canvasRef}
                  style={{
                    maxWidth: '100%',
                    height: 'auto',
                    borderRadius: 8,
                    boxShadow: 'var(--shadow-md)',
                  }}
                />
              )
            ) : objectUrl ? (
              <img
                src={objectUrl}
                alt={doc.displayName}
                style={{
                  maxWidth: '100%',
                  maxHeight: '55vh',
                  transform: `scale(${zoom}) rotate(${rotation}deg)`,
                  transition: 'transform 160ms ease',
                  borderRadius: 8,
                  boxShadow: 'var(--shadow-md)',
                }}
              />
            ) : (
              <div className="lv-alert lv-alert-warning">
                <AlertCircle size={18} />
                <span>Original file preview is unavailable for this record.</span>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'summary' && summary && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span className={`lv-badge ${getCategoryBadgeClass(doc.category)}`}>{doc.category}</span>
              <span className={`lv-badge ${expiryStatus.badgeClass}`}>{expiryStatus.label}</span>
              <Badge variant="neutral">Uploaded {formatDate(doc.uploadTimestamp)}</Badge>
            </div>
            <Button size="sm" variant="secondary" onClick={handleCopySummary}>
              <Copy size={15} />
              Copy Summary
            </Button>
          </div>

          <div style={{ padding: 18, borderRadius: 14, background: 'var(--bg-primary)', border: '1px solid var(--border-color)' }}>
            <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 8 }}>
              Local Extractive Summary
            </div>
            <p style={{ color: summary.hasEnoughText ? 'var(--text-primary)' : 'var(--text-secondary)', lineHeight: 1.65 }}>
              {summary.summaryText}
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
            <div style={{ padding: 16, borderRadius: 14, border: '1px solid var(--border-color)' }}>
              <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 10 }}>Important Keywords</div>
              {summary.keywords.length === 0 ? (
                <div className="caption-text">No keywords extracted.</div>
              ) : (
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {summary.keywords.map((kw) => (
                    <Badge key={kw} variant="purple">{kw}</Badge>
                  ))}
                </div>
              )}
            </div>

            <div style={{ padding: 16, borderRadius: 14, border: '1px solid var(--border-color)' }}>
              <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Calendar size={15} style={{ color: 'var(--purple-primary)' }} />
                Important Dates
              </div>
              {summary.importantDates.length === 0 ? (
                <div className="caption-text">No dates detected or confirmed.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13.5 }}>
                  {summary.importantDates.map((item, idx) => (
                    <div key={`${item.label}_${idx}`} style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                      <span className="supporting-text">{item.label}</span>
                      <strong>{item.value}</strong>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {summary.detectedIdentifiers.length > 0 && (
            <div style={{ padding: 14, borderRadius: 12, border: '1px solid var(--border-color)' }}>
              <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 8 }}>
                Detected Identifier Patterns
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {summary.detectedIdentifiers.map((idLabel) => (
                  <Badge key={idLabel} variant="teal">{idLabel}</Badge>
                ))}
              </div>
            </div>
          )}

          <div className="caption-text">
            SHA-256 Digest: <code>{doc.sha256Hash || 'Unavailable'}</code> • Last modified {formatDateTime(doc.lastModifiedTimestamp)}
          </div>
        </div>
      )}

      {activeTab === 'ocr' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <div className="supporting-text">
              Method: <strong>{doc.ocrMethod || 'Not processed'}</strong>
              {doc.ocrConfidence > 0 ? ` • OCR Confidence: ${doc.ocrConfidence}%` : ''}
            </div>
            <Button size="sm" variant="secondary" onClick={handleCopyOcr} disabled={!doc.ocrText}>
              <Copy size={15} />
              Copy Text
            </Button>
          </div>
          <textarea
            className="lv-textarea"
            readOnly
            value={doc.ocrText || 'No extracted text stored for this document.'}
            style={{ minHeight: 280, fontFamily: 'var(--font-mono)', fontSize: 13.5 }}
          />
        </div>
      )}
    </Modal>
  );
}
