import React, { useEffect, useRef, useState } from 'react';
import { Eye, FileText, ArrowRight, MoreVertical, Edit3, Pin, Download } from 'lucide-react';
import Button from '../common/Button.jsx';
import { getExpiryStatus } from '../../services/dateExtractionService.js';
import {
  formatDate,
  getCategoryBadgeClass,
  getShortFileType,
} from '../../utils/formatters.js';

export default function RecentDocumentsCard({
  documents,
  onPreview,
  onEdit,
  onTogglePin,
  onDownload,
  onViewAll,
}) {
  const recent = documents.slice(0, 6);
  const [openMenuId, setOpenMenuId] = useState(null);
  const menuWrapRef = useRef(null);

  useEffect(() => {
    const close = (e) => {
      if (menuWrapRef.current && !menuWrapRef.current.contains(e.target)) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  return (
    <div className="lv-card" ref={menuWrapRef}>
      <div className="lv-card-header">
        <div className="lv-card-title-group">
          <h3 className="card-heading">Recent Documents</h3>
          <span className="supporting-text">Latest documents saved in your local vault</span>
        </div>
        <Button size="sm" variant="ghost" onClick={onViewAll}>
          Explore All
          <ArrowRight size={15} />
        </Button>
      </div>

      {recent.length === 0 ? (
        <div style={{ padding: '40px 16px', textAlign: 'center' }} className="supporting-text">
          No documents uploaded yet. Upload your first PDF or image document to get started.
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
            gap: 14,
          }}
        >
          {recent.map((doc) => {
            const exp = getExpiryStatus(doc.confirmedExpiryDate);
            const fileType = getShortFileType(doc.mimeType, doc.originalFileName);
            const menuOpen = openMenuId === doc.id;

            return (
              <div
                key={doc.id}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                  padding: 14,
                  borderRadius: 16,
                  border: '1px solid var(--border-color)',
                  background: 'var(--bg-primary)',
                  position: 'relative',
                }}
              >
                <div
                  onClick={() => onPreview(doc)}
                  style={{
                    height: 112,
                    borderRadius: 12,
                    overflow: 'hidden',
                    background: '#FFFFFF',
                    border: '1px solid var(--border-color)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    position: 'relative',
                  }}
                >
                  {doc.thumbnailDataUrl ? (
                    <img
                      src={doc.thumbnailDataUrl}
                      alt={doc.displayName}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, color: 'var(--purple-deep)' }}>
                      <FileText size={28} />
                      <span style={{ fontSize: 12, fontWeight: 700 }}>{fileType}</span>
                    </div>
                  )}
                  <span
                    className="lv-badge lv-badge-neutral"
                    style={{ position: 'absolute', top: 8, right: 8, background: 'rgba(255,255,255,0.92)' }}
                  >
                    {fileType}
                  </span>
                </div>

                <div style={{ minWidth: 0 }}>
                  <div
                    onClick={() => onPreview(doc)}
                    style={{
                      fontWeight: 700,
                      fontSize: 15,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      cursor: 'pointer',
                    }}
                    title={doc.displayName}
                  >
                    {doc.displayName}
                  </div>
                  <div className="caption-text" style={{ marginTop: 2 }}>
                    {formatDate(doc.uploadTimestamp)}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <span className={`lv-badge ${getCategoryBadgeClass(doc.category)}`}>
                    {doc.category}
                  </span>
                  <span className={`lv-badge ${exp.badgeClass}`}>
                    {exp.shortLabel || exp.label}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto', paddingTop: 6 }}>
                  <Button size="sm" variant="secondary" onClick={() => onPreview(doc)}>
                    <Eye size={14} />
                    View
                  </Button>

                  <div className="lv-dropdown">
                    <button
                      type="button"
                      className="lv-icon-btn"
                      style={{ width: 34, height: 34 }}
                      aria-label={`Quick actions for ${doc.displayName}`}
                      onClick={() => setOpenMenuId(menuOpen ? null : doc.id)}
                    >
                      <MoreVertical size={15} />
                    </button>

                    {menuOpen && (
                      <div className="lv-dropdown-menu" style={{ minWidth: 190 }}>
                        <button
                          type="button"
                          className="lv-dropdown-item"
                          onClick={() => {
                            setOpenMenuId(null);
                            onEdit?.(doc);
                          }}
                        >
                          <Edit3 size={15} />
                          Edit Details
                        </button>
                        <button
                          type="button"
                          className="lv-dropdown-item"
                          onClick={() => {
                            setOpenMenuId(null);
                            onTogglePin?.(doc);
                          }}
                        >
                          <Pin size={15} />
                          {doc.pinned ? 'Unpin Favourite' : 'Pin to Favourites'}
                        </button>
                        <button
                          type="button"
                          className="lv-dropdown-item"
                          onClick={() => {
                            setOpenMenuId(null);
                            onDownload?.(doc);
                          }}
                        >
                          <Download size={15} />
                          Download Original
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
