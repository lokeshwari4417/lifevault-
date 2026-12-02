import React from 'react';
import {
  Eye,
  Edit3,
  Download,
  Trash2,
  Copy,
  FileText,
  Image as ImageIcon,
  CalendarClock,
} from 'lucide-react';
import { getExpiryStatus } from '../../services/dateExtractionService.js';
import {
  formatBytes,
  formatDate,
  getCategoryBadgeClass,
  getShortFileType,
} from '../../utils/formatters.js';

export default function DocumentCard({
  doc,
  selected,
  onToggleSelect,
  onPreview,
  onEdit,
  onDownload,
  onCopyText,
  onDelete,
}) {
  const shortType = getShortFileType(doc.mimeType, doc.originalFileName);
  const expiry = getExpiryStatus(doc.confirmedExpiryDate);

  return (
    <div className="lv-card lv-card-interactive lv-doc-card">
      <div className="lv-doc-thumb" onClick={() => onPreview(doc)} style={{ cursor: 'pointer' }}>
        {doc.thumbnailDataUrl ? (
          <img src={doc.thumbnailDataUrl} alt={doc.displayName} />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, color: 'var(--text-muted)' }}>
            {shortType === 'PDF' ? <FileText size={34} /> : <ImageIcon size={34} />}
            <span style={{ fontSize: 12, fontWeight: 700 }}>{shortType}</span>
          </div>
        )}

        <label
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'absolute',
            top: 10,
            left: 10,
            background: 'rgba(255,255,255,0.94)',
            borderRadius: 8,
            padding: '4px 6px',
            display: 'flex',
            alignItems: 'center',
            boxShadow: 'var(--shadow-xs)',
            cursor: 'pointer',
          }}
        >
          <input
            type="checkbox"
            checked={selected}
            onChange={() => onToggleSelect(doc.id)}
            aria-label={`Select ${doc.displayName}`}
          />
        </label>

        <span
          className="lv-badge lv-badge-neutral"
          style={{
            position: 'absolute',
            top: 10,
            right: 10,
            background: 'rgba(255,255,255,0.94)',
          }}
        >
          {shortType}
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
        <div
          onClick={() => onPreview(doc)}
          style={{
            fontWeight: 700,
            fontSize: 16,
            color: 'var(--text-primary)',
            cursor: 'pointer',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
          title={doc.displayName}
        >
          {doc.displayName}
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <span className={`lv-badge ${getCategoryBadgeClass(doc.category)}`}>
            {doc.category}
          </span>
          <span className={`lv-badge ${expiry.badgeClass}`}>
            {expiry.shortLabel || expiry.label}
          </span>
        </div>

        <div className="caption-text" style={{ display: 'flex', justifyContent: 'space-between', marginTop: 2 }}>
          <span>Uploaded {formatDate(doc.uploadTimestamp)}</span>
          <span>{formatBytes(doc.fileSize)}</span>
        </div>

        {doc.confirmedExpiryDate && (
          <div className="caption-text" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <CalendarClock size={13} />
            <span>Expiry: {formatDate(doc.confirmedExpiryDate)}</span>
          </div>
        )}
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingTop: 12,
          borderTop: '1px solid var(--border-color)',
          gap: 6,
        }}
      >
        <button
          type="button"
          className="lv-btn lv-btn-secondary lv-btn-sm"
          onClick={() => onPreview(doc)}
          style={{ flex: 1 }}
        >
          <Eye size={14} />
          View
        </button>

        <button
          type="button"
          className="lv-icon-btn"
          title="Edit document info"
          aria-label="Edit document info"
          onClick={() => onEdit(doc)}
          style={{ width: 34, height: 34 }}
        >
          <Edit3 size={15} />
        </button>

        <button
          type="button"
          className="lv-icon-btn"
          title="Copy extracted text"
          aria-label="Copy extracted text"
          onClick={() => onCopyText(doc)}
          style={{ width: 34, height: 34 }}
        >
          <Copy size={15} />
        </button>

        <button
          type="button"
          className="lv-icon-btn"
          title="Download original file"
          aria-label="Download original file"
          onClick={() => onDownload(doc)}
          style={{ width: 34, height: 34 }}
        >
          <Download size={15} />
        </button>

        <button
          type="button"
          className="lv-icon-btn"
          title="Delete document"
          aria-label="Delete document"
          onClick={() => onDelete(doc)}
          style={{ width: 34, height: 34, color: 'var(--danger)' }}
        >
          <Trash2 size={15} />
        </button>
      </div>
    </div>
  );
}
