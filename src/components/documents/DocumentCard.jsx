import React, { useEffect, useRef, useState } from 'react';
import {
  Eye,
  Edit3,
  Download,
  Trash2,
  Copy,
  FileText,
  Image as ImageIcon,
  CalendarClock,
  Pin,
  MoreVertical,
  ScanText,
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
  onTogglePin,
  onPreview,
  onEdit,
  onOpenInOcr,
  onDownload,
  onCopyText,
  onDelete,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const close = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [menuOpen]);

  const shortType = getShortFileType(doc.mimeType, doc.originalFileName);
  const expiry = getExpiryStatus(doc.confirmedExpiryDate);

  // Organic height variation for Pinterest-inspired masonry feel
  const thumbHeight = shortType === 'PDF' ? 210 : doc.pinned ? 185 : 156;
  const snippet = (doc.notes || doc.ocrText || '').replace(/\s+/g, ' ').trim();

  return (
    <article className="lv-card lv-masonry-item" style={doc.pinned ? { borderColor: '#D6C4F2', background: 'linear-gradient(180deg, #FFFFFF 0%, #FCF9FF 100%)' } : undefined}>
      {/* Visual Thumbnail + Hover Overlay */}
      <div
        className="lv-doc-thumb"
        style={{ height: thumbHeight, cursor: 'pointer' }}
        onClick={() => onPreview(doc)}
      >
        {doc.thumbnailDataUrl ? (
          <img src={doc.thumbnailDataUrl} alt={doc.displayName} loading="lazy" />
        ) : (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              width: '100%',
              height: '100%',
              background:
                shortType === 'PDF'
                  ? 'linear-gradient(135deg, var(--purple-soft) 0%, var(--peach-soft) 100%)'
                  : 'linear-gradient(135deg, var(--sage-soft) 0%, var(--purple-soft) 100%)',
              color: 'var(--purple-deep)',
            }}
          >
            {shortType === 'PDF' ? <FileText size={38} /> : <ImageIcon size={38} />}
            <span style={{ fontSize: 13, fontWeight: 800, letterSpacing: '0.04em' }}>
              {shortType} DOCUMENT
            </span>
          </div>
        )}

        {/* Top Left Selection Checkbox */}
        <label
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'absolute',
            top: 10,
            left: 10,
            background: 'rgba(255,255,255,0.94)',
            borderRadius: 10,
            padding: '5px 7px',
            display: 'flex',
            alignItems: 'center',
            boxShadow: 'var(--shadow-xs)',
            cursor: 'pointer',
            zIndex: 3,
          }}
        >
          <input
            type="checkbox"
            checked={selected}
            onChange={() => onToggleSelect(doc.id)}
            aria-label={`Select ${doc.displayName}`}
          />
        </label>

        {/* Top Right Type + Pin Indicator */}
        <div
          style={{
            position: 'absolute',
            top: 10,
            right: 10,
            display: 'flex',
            gap: 6,
            alignItems: 'center',
            zIndex: 3,
          }}
        >
          {doc.pinned && (
            <span
              className="lv-badge lv-badge-lavender"
              style={{ background: 'rgba(240, 233, 250, 0.96)', padding: '5px 8px' }}
              title="Pinned Favourite"
            >
              <Pin size={12} />
            </span>
          )}
          <span
            className="lv-badge lv-badge-neutral"
            style={{ background: 'rgba(255,255,255,0.94)' }}
          >
            {shortType}
          </span>
        </div>

        {/* Hover Overlay */}
        <div className="lv-doc-thumb-overlay">
          <span
            style={{
              background: '#FFFFFF',
              color: 'var(--text-primary)',
              borderRadius: 999,
              padding: '6px 14px',
              fontSize: 13,
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            <Eye size={14} />
            Preview
          </span>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onTogglePin?.(doc);
            }}
            aria-label={doc.pinned ? `Unpin ${doc.displayName}` : `Pin ${doc.displayName}`}
            style={{
              border: 'none',
              borderRadius: 999,
              width: 34,
              height: 34,
              background: doc.pinned ? 'var(--purple-deep)' : 'rgba(255,255,255,0.95)',
              color: doc.pinned ? '#FFFFFF' : 'var(--text-primary)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            <Pin size={15} />
          </button>
        </div>
      </div>

      {/* Card Body */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
        <div
          onClick={() => onPreview(doc)}
          style={{
            fontWeight: 700,
            fontSize: 17,
            color: 'var(--text-primary)',
            cursor: 'pointer',
            lineHeight: 1.35,
          }}
          title={doc.displayName}
        >
          {doc.displayName}
        </div>

        {snippet && (
          <p
            className="caption-text"
            style={{
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {snippet}
          </p>
        )}

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <span className={`lv-badge ${getCategoryBadgeClass(doc.category)}`}>
            {doc.category}
          </span>
          <span className={`lv-badge ${expiry.badgeClass}`}>
            {expiry.shortLabel || expiry.label}
          </span>
        </div>

        <div className="caption-text" style={{ display: 'flex', justifyContent: 'space-between', marginTop: 2 }}>
          <span>{formatDate(doc.uploadTimestamp)}</span>
          <span>{formatBytes(doc.fileSize)}</span>
        </div>

        {doc.confirmedExpiryDate && (
          <div className="caption-text" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <CalendarClock size={13} />
            <span>Expiry: {formatDate(doc.confirmedExpiryDate)}</span>
          </div>
        )}
      </div>

      {/* Card Footer Actions */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingTop: 12,
          borderTop: '1px solid var(--border-color)',
          gap: 8,
        }}
      >
        <button
          type="button"
          className="lv-btn lv-btn-secondary lv-btn-sm"
          onClick={() => onPreview(doc)}
          style={{ flex: 1 }}
        >
          <Eye size={14} />
          Open
        </button>

        <button
          type="button"
          className="lv-icon-btn"
          style={{
            width: 36,
            height: 36,
            background: doc.pinned ? 'var(--purple-soft)' : undefined,
            color: doc.pinned ? 'var(--purple-deep)' : undefined,
          }}
          title={doc.pinned ? 'Unpin favourite' : 'Pin favourite'}
          aria-label={doc.pinned ? 'Unpin favourite' : 'Pin favourite'}
          onClick={() => onTogglePin?.(doc)}
        >
          <Pin size={15} />
        </button>

        <div className="lv-dropdown" ref={menuRef}>
          <button
            type="button"
            className="lv-icon-btn"
            style={{ width: 36, height: 36 }}
            aria-label={`More actions for ${doc.displayName}`}
            onClick={() => setMenuOpen((o) => !o)}
          >
            <MoreVertical size={16} />
          </button>

          {menuOpen && (
            <div className="lv-dropdown-menu" style={{ minWidth: 205 }}>
              <button
                type="button"
                className="lv-dropdown-item"
                onClick={() => {
                  setMenuOpen(false);
                  onEdit(doc);
                }}
              >
                <Edit3 size={15} />
                Edit Metadata
              </button>
              <button
                type="button"
                className="lv-dropdown-item"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenInOcr?.(doc);
                }}
              >
                <ScanText size={15} />
                Open in OCR Scanner
              </button>
              <button
                type="button"
                className="lv-dropdown-item"
                onClick={() => {
                  setMenuOpen(false);
                  onCopyText(doc);
                }}
              >
                <Copy size={15} />
                Copy Extracted Text
              </button>
              <button
                type="button"
                className="lv-dropdown-item"
                onClick={() => {
                  setMenuOpen(false);
                  onDownload(doc);
                }}
              >
                <Download size={15} />
                Download Original
              </button>
              <div className="lv-dropdown-divider" />
              <button
                type="button"
                className="lv-dropdown-item"
                style={{ color: 'var(--danger)' }}
                onClick={() => {
                  setMenuOpen(false);
                  onDelete(doc);
                }}
              >
                <Trash2 size={15} />
                Delete Document
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
