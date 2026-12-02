import React from 'react';
import { Eye, Edit3, Download, Trash2, Copy, Pin } from 'lucide-react';
import { getExpiryStatus } from '../../services/dateExtractionService.js';
import {
  formatBytes,
  formatDate,
  getCategoryBadgeClass,
  getShortFileType,
} from '../../utils/formatters.js';

export default function DocumentTable({
  documents,
  selectedIds,
  onToggleSelect,
  onToggleSelectAll,
  onTogglePin,
  onPreview,
  onEdit,
  onDownload,
  onCopyText,
  onDelete,
}) {
  const allSelected =
    documents.length > 0 && documents.every((d) => selectedIds.includes(d.id));

  return (
    <div className="lv-table-wrap">
      <table className="lv-table">
        <thead>
          <tr>
            <th style={{ width: 42 }}>
              <input
                type="checkbox"
                checked={allSelected}
                onChange={onToggleSelectAll}
                aria-label="Select all visible documents"
              />
            </th>
            <th>Document Name</th>
            <th>Category</th>
            <th>Type</th>
            <th>Size</th>
            <th>Uploaded</th>
            <th>Expiry Status</th>
            <th style={{ textAlign: 'right' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {documents.map((doc) => {
            const expiry = getExpiryStatus(doc.confirmedExpiryDate);
            const shortType = getShortFileType(doc.mimeType, doc.originalFileName);
            return (
              <tr key={doc.id}>
                <td>
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(doc.id)}
                    onChange={() => onToggleSelect(doc.id)}
                    aria-label={`Select ${doc.displayName}`}
                  />
                </td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {doc.pinned && (
                      <Pin size={14} style={{ color: 'var(--purple-deep)', flexShrink: 0 }} title="Pinned Favourite" />
                    )}
                    <div>
                      <button
                        type="button"
                        onClick={() => onPreview(doc)}
                        style={{
                          border: 'none',
                          background: 'transparent',
                          padding: 0,
                          textAlign: 'left',
                          fontWeight: 700,
                          color: 'var(--text-primary)',
                        }}
                      >
                        {doc.displayName}
                      </button>
                      <div className="caption-text">{doc.originalFileName}</div>
                    </div>
                  </div>
                </td>
                <td>
                  <span className={`lv-badge ${getCategoryBadgeClass(doc.category)}`}>
                    {doc.category}
                  </span>
                </td>
                <td>
                  <span className="lv-badge lv-badge-neutral">{shortType}</span>
                </td>
                <td>{formatBytes(doc.fileSize)}</td>
                <td>{formatDate(doc.uploadTimestamp)}</td>
                <td>
                  <span className={`lv-badge ${expiry.badgeClass}`}>
                    {doc.confirmedExpiryDate
                      ? `${formatDate(doc.confirmedExpiryDate)} • ${expiry.shortLabel || expiry.label}`
                      : 'No Expiry'}
                  </span>
                </td>
                <td>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                    <button
                      type="button"
                      className="lv-icon-btn"
                      style={{
                        width: 34,
                        height: 34,
                        color: doc.pinned ? 'var(--purple-deep)' : undefined,
                        background: doc.pinned ? 'var(--purple-soft)' : undefined,
                      }}
                      title={doc.pinned ? 'Unpin favourite' : 'Pin favourite'}
                      onClick={() => onTogglePin?.(doc)}
                    >
                      <Pin size={14} />
                    </button>
                    <button
                      type="button"
                      className="lv-icon-btn"
                      style={{ width: 34, height: 34 }}
                      title="Preview"
                      onClick={() => onPreview(doc)}
                    >
                      <Eye size={14} />
                    </button>
                    <button
                      type="button"
                      className="lv-icon-btn"
                      style={{ width: 34, height: 34 }}
                      title="Edit"
                      onClick={() => onEdit(doc)}
                    >
                      <Edit3 size={14} />
                    </button>
                    <button
                      type="button"
                      className="lv-icon-btn"
                      style={{ width: 34, height: 34 }}
                      title="Copy OCR text"
                      onClick={() => onCopyText(doc)}
                    >
                      <Copy size={14} />
                    </button>
                    <button
                      type="button"
                      className="lv-icon-btn"
                      style={{ width: 34, height: 34 }}
                      title="Download"
                      onClick={() => onDownload(doc)}
                    >
                      <Download size={14} />
                    </button>
                    <button
                      type="button"
                      className="lv-icon-btn"
                      style={{ width: 34, height: 34, color: 'var(--danger)' }}
                      title="Delete"
                      onClick={() => onDelete(doc)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
