import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ScanText,
  UploadCloud,
  Copy,
  Edit3,
  Save,
  RotateCcw,
  FileText,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import Button from '../components/common/Button.jsx';
import Badge from '../components/common/Badge.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import { useObjectUrl } from '../hooks/useObjectUrl.js';
import { extractDocumentText } from '../services/ocrService.js';
import { destroyPdfDocument, loadPdfDocument, renderPdfPageToCanvas } from '../services/pdfService.js';
import { classifyDocument } from '../services/classificationService.js';
import { extractDatesFromText } from '../services/dateExtractionService.js';
import { validateUploadFile } from '../utils/validation.js';
import { analyzeFileLocally } from '../services/documentService.js';

function OcrWorkspacePane({
  selectedDoc,
  scratchFile,
  demoMode,
  onSavedNewDoc,
  onUpdateDocument,
  onSaveAnalyzedDocument,
  notify,
}) {
  const [ocrText, setOcrText] = useState(selectedDoc?.ocrText || '');
  const [isEditing, setIsEditing] = useState(Boolean(scratchFile));
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState('');
  const [ocrWarning, setOcrWarning] = useState(null);
  const [ocrMeta, setOcrMeta] = useState({
    method: selectedDoc?.ocrMethod || '',
    confidence: selectedDoc?.ocrConfidence || 0,
  });
  const [error, setError] = useState(null);
  const [zoom, setZoom] = useState(1);

  const [pdfDoc, setPdfDoc] = useState(null);
  const [pdfPage, setPdfPage] = useState(1);
  const [pdfTotalPages, setPdfTotalPages] = useState(1);
  const canvasRef = useRef(null);

  const activeBlob = scratchFile || selectedDoc?.fileBlob || null;
  const activeName = scratchFile?.name || selectedDoc?.originalFileName || '';
  const activeMime = scratchFile?.type || selectedDoc?.mimeType || '';
  const isPdf = activeMime === 'application/pdf' || activeName.toLowerCase().endsWith('.pdf');

  const imageUrl = useObjectUrl(!isPdf ? activeBlob : null);

  useEffect(() => {
    if (!activeBlob || !isPdf) return undefined;

    let cancelled = false;
    let instance = null;
    loadPdfDocument(activeBlob)
      .then((doc) => {
        if (cancelled) {
          destroyPdfDocument(doc);
          return;
        }
        instance = doc;
        setPdfDoc(doc);
        setPdfTotalPages(doc.numPages);
        setPdfPage(1);
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message || 'Unable to render PDF preview.');
      });

    return () => {
      cancelled = true;
      if (instance) destroyPdfDocument(instance);
      setPdfDoc(null);
    };
  }, [activeBlob, isPdf]);

  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;
    renderPdfPageToCanvas(pdfDoc, pdfPage, 1.3 * zoom, canvasRef.current).catch(() => {});
  }, [pdfDoc, pdfPage, zoom]);

  const runOcr = async (blobToScan = activeBlob, mimeToScan = activeMime, nameToScan = activeName) => {
    if (!blobToScan) return;
    setProcessing(true);
    setProgress(5);
    setStage('Initializing local OCR engine...');
    setError(null);
    setOcrWarning(null);

    try {
      const result = await extractDocumentText(blobToScan, mimeToScan, nameToScan, (info) => {
        setStage(info.stage);
        setProgress(info.progress);
      });
      setOcrText(result.text);
      setOcrMeta({ method: result.sourceMethod, confidence: result.confidence });
      setOcrWarning(result.warning);
      setIsEditing(true);
      notify?.('Local OCR extraction completed.', 'success');
    } catch (err) {
      setError(err?.message || 'OCR processing failed. You can retry or check the file.');
    } finally {
      setProcessing(false);
    }
  };

  // Auto-run OCR when a fresh scratch file mounts
  const ranInitialScratchRef = useRef(false);
  useEffect(() => {
    if (scratchFile && !ranInitialScratchRef.current) {
      ranInitialScratchRef.current = true;
      runOcr(scratchFile, scratchFile.type, scratchFile.name);
    }
  });

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(ocrText || '');
      notify?.('Extracted text copied to clipboard.', 'success');
    } catch {
      notify?.('Could not copy text.', 'error');
    }
  };

  const handleSaveText = async () => {
    try {
      if (scratchFile) {
        if (demoMode) {
          notify?.('Exit Demo Mode to save a newly scanned document to IndexedDB.', 'warning');
          return;
        }
        setProcessing(true);
        setStage('Saving document & updated OCR text to IndexedDB...');
        const analyzed = await analyzeFileLocally(scratchFile, { runOcr: false });
        const cls = classifyDocument({ text: ocrText, fileName: scratchFile.name });
        const dates = extractDatesFromText(ocrText);

        const saved = await onSaveAnalyzedDocument(
          {
            ...analyzed,
            ocrText,
            ocrConfidence: ocrMeta.confidence,
            ocrMethod: ocrMeta.method || 'Tesseract.js OCR',
            category: cls.category,
            classificationConfidence: cls.confidence,
            keywords: cls.matchedKeywords,
            detectedDates: dates.detectedDates,
            confirmedExpiryDate: dates.suggestedExpiryDate,
          },
          {
            displayName: cls.suggestedTitle || scratchFile.name,
            userConfirmed: true,
          }
        );
        setIsEditing(false);
        onSavedNewDoc(saved?.id || null);
        notify?.('Scanned document and OCR text saved to vault.', 'success');
      } else if (selectedDoc) {
        const dates = extractDatesFromText(ocrText);
        await onUpdateDocument(selectedDoc.id, {
          ocrText,
          ocrConfidence: ocrMeta.confidence,
          ocrMethod: ocrMeta.method,
          detectedDates: dates.detectedDates,
        });
        setIsEditing(false);
        notify?.('Corrected OCR text saved to IndexedDB.', 'success');
      }
    } catch (err) {
      notify?.(err?.message || 'Failed to save OCR text.', 'error');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="lv-ocr-grid">
      {/* Left: Preview + Page Nav + Zoom Controls */}
      <div className="lv-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div>
            <h3 className="card-heading">Document Preview</h3>
            <span className="caption-text">{activeName}</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.2).toFixed(2))))}
              aria-label="Zoom out preview"
            >
              <ZoomOut size={14} />
            </Button>
            <span style={{ fontSize: 13, fontWeight: 700, minWidth: 44, textAlign: 'center' }}>
              {Math.round(zoom * 100)}%
            </span>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.2).toFixed(2))))}
              aria-label="Zoom in preview"
            >
              <ZoomIn size={14} />
            </Button>

            {isPdf && pdfTotalPages > 1 && (
              <>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={pdfPage <= 1}
                  onClick={() => setPdfPage((p) => Math.max(1, p - 1))}
                  aria-label="Previous PDF page"
                >
                  <ChevronLeft size={14} />
                </Button>
                <span style={{ fontSize: 13, fontWeight: 700 }}>
                  {pdfPage} / {pdfTotalPages}
                </span>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={pdfPage >= pdfTotalPages}
                  onClick={() => setPdfPage((p) => Math.min(pdfTotalPages, p + 1))}
                  aria-label="Next PDF page"
                >
                  <ChevronRight size={14} />
                </Button>
              </>
            )}
          </div>
        </div>

        <div className="lv-preview-stage">
          {isPdf ? (
            <canvas
              ref={canvasRef}
              style={{ maxWidth: '100%', height: 'auto', borderRadius: 10, boxShadow: 'var(--shadow-sm)' }}
            />
          ) : imageUrl ? (
            <img
              src={imageUrl}
              alt={activeName}
              style={{
                maxWidth: '100%',
                maxHeight: '56vh',
                transform: `scale(${zoom})`,
                transformOrigin: 'center center',
                transition: 'transform 160ms ease',
                borderRadius: 10,
                boxShadow: 'var(--shadow-sm)',
              }}
            />
          ) : (
            <div className="supporting-text">Preview unavailable</div>
          )}
        </div>
      </div>

      {/* Right: OCR Status + Extracted Text + Edit/Copy/Save/Retry */}
      <div className="lv-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div>
            <h3 className="card-heading">Extracted Text</h3>
            <div style={{ display: 'flex', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
              {ocrMeta.method && <Badge variant="lavender">{ocrMeta.method}</Badge>}
              {ocrMeta.confidence > 0 && (
                <Badge variant={ocrMeta.confidence >= 70 ? 'success' : 'warning'}>
                  Confidence: {ocrMeta.confidence}%
                </Badge>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Button
              size="sm"
              variant="secondary"
              disabled={processing}
              onClick={() => runOcr()}
            >
              <RotateCcw size={14} />
              Retry OCR
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={!ocrText}
              onClick={handleCopyText}
            >
              <Copy size={14} />
              Copy Text
            </Button>
            {!isEditing && (
              <Button
                size="sm"
                variant="secondary"
                disabled={processing}
                onClick={() => setIsEditing(true)}
              >
                <Edit3 size={14} />
                Edit
              </Button>
            )}
          </div>
        </div>

        {processing && (
          <div style={{ padding: 16, borderRadius: 14, background: 'var(--bg-primary)', border: '1px solid var(--border-color)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, marginBottom: 8 }}>
              <span style={{ fontWeight: 600 }}>{stage}</span>
              <strong>{progress}%</strong>
            </div>
            <div className="lv-progress-track">
              <div className="lv-progress-fill" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}

        {error && (
          <div className="lv-alert lv-alert-danger">
            <AlertTriangle size={18} />
            <span>{error}</span>
          </div>
        )}

        {ocrWarning && (
          <div className="lv-alert lv-alert-warning">
            <AlertTriangle size={18} />
            <span>{ocrWarning}</span>
          </div>
        )}

        <textarea
          className="lv-textarea"
          readOnly={!isEditing && !scratchFile}
          value={ocrText}
          onChange={(e) => setOcrText(e.target.value)}
          placeholder="Extracted text will appear here after OCR runs. Click 'Retry OCR' or 'Edit' to modify."
          style={{
            minHeight: 340,
            fontFamily: 'var(--font-mono)',
            fontSize: 13.5,
            background: isEditing || scratchFile ? '#FFFFFF' : 'var(--bg-primary)',
          }}
        />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span className="caption-text">
            <FileText size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
            {ocrText.length} characters • Processed locally in browser
          </span>

          <Button
            variant="primary"
            disabled={processing || (!isEditing && !scratchFile)}
            onClick={handleSaveText}
          >
            {scratchFile ? (
              <>
                <CheckCircle2 size={16} />
                Save Document to Vault
              </>
            ) : (
              <>
                <Save size={16} />
                Save Changes to IndexedDB
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function OCRScanner({
  documents,
  selectedDocId,
  onSelectDocId,
  demoMode,
  onUpdateDocument,
  onSaveAnalyzedDocument,
  notify,
}) {
  const [scratchEntry, setScratchEntry] = useState(null); // { key, file }
  const fileInputRef = useRef(null);

  const selectedDoc = useMemo(
    () => documents.find((d) => d.id === selectedDocId) || null,
    [documents, selectedDocId]
  );

  const handleScratchUpload = async (file) => {
    if (!file) return;
    const validation = await validateUploadFile(file);
    if (!validation.valid) {
      notify?.(validation.error, 'error');
      return;
    }
    setScratchEntry({ key: `scratch_${Date.now()}`, file });
    onSelectDocId(null);
  };

  const activeKey = scratchEntry ? scratchEntry.key : selectedDoc?.id || 'empty';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div className="lv-page-header">
        <div>
          <h2 className="page-heading">OCR Scanner & Text Editor</h2>
          <p className="lv-page-subtitle">
            Run browser-local Tesseract.js & PDF.js text extraction, zoom previews, edit text, and save corrections.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <select
            className="lv-select"
            aria-label="Choose a stored document for OCR"
            value={scratchEntry ? '' : selectedDocId || ''}
            onChange={(e) => {
              setScratchEntry(null);
              onSelectDocId(e.target.value || null);
            }}
            style={{ width: 270 }}
          >
            <option value="">Select a vault document...</option>
            {documents.map((doc) => (
              <option key={doc.id} value={doc.id}>
                {doc.displayName}
              </option>
            ))}
          </select>

          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
            onChange={(e) => {
              handleScratchUpload(e.target.files?.[0]);
              e.target.value = '';
            }}
            style={{ display: 'none' }}
          />
          <Button variant="primary" onClick={() => fileInputRef.current?.click()}>
            <UploadCloud size={16} />
            Scan New File
          </Button>
        </div>
      </div>

      {!scratchEntry && !selectedDoc ? (
        <EmptyState
          icon={ScanText}
          title="Select or Upload a Document to Scan"
          description="Pick an existing document from the dropdown above or click 'Scan New File' to run local OCR using Tesseract.js and PDF.js."
          action={
            <Button variant="primary" onClick={() => fileInputRef.current?.click()}>
              <UploadCloud size={16} />
              Choose Image or PDF
            </Button>
          }
        />
      ) : (
        <OcrWorkspacePane
          key={activeKey}
          selectedDoc={selectedDoc}
          scratchFile={scratchEntry?.file || null}
          demoMode={demoMode}
          onSavedNewDoc={(newId) => {
            setScratchEntry(null);
            if (newId) onSelectDocId(newId);
          }}
          onUpdateDocument={onUpdateDocument}
          onSaveAnalyzedDocument={onSaveAnalyzedDocument}
          notify={notify}
        />
      )}
    </div>
  );
}
