import React from 'react';
import { Eye, FileText, ArrowRight } from 'lucide-react';
import Button from '../common/Button.jsx';
import { getExpiryStatus } from '../../services/dateExtractionService.js';
import {
  formatDate,
  getCategoryBadgeClass,
  getShortFileType,
} from '../../utils/formatters.js';

export default function RecentDocumentsCard({ documents, onPreview, onViewAll }) {
  const recent = documents.slice(0, 5);

  return (
    <div className="lv-card">
      <div className="lv-card-header">
        <div className="lv-card-title-group">
          <h3 className="card-heading">Recent Documents</h3>
          <span className="supporting-text">Latest documents saved in your local vault</span>
        </div>
        <Button size="sm" variant="ghost" onClick={onViewAll}>
          View All
          <ArrowRight size={15} />
        </Button>
      </div>

      {recent.length === 0 ? (
        <div style={{ padding: '36px 16px', textAlign: 'center' }} className="supporting-text">
          No documents uploaded yet. Upload your first PDF or image document to get started.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {recent.map((doc) => {
            const exp = getExpiryStatus(doc.confirmedExpiryDate);
            const fileType = getShortFileType(doc.mimeType, doc.originalFileName);
            return (
              <div
                key={doc.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  padding: '12px 14px',
                  borderRadius: 12,
                  border: '1px solid var(--border-color)',
                  background: 'var(--bg-primary)',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1 }}>
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 10,
                      background: 'var(--purple-soft)',
                      color: 'var(--purple-primary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <FileText size={18} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontWeight: 700,
                        fontSize: 14.5,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {doc.displayName}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 3, flexWrap: 'wrap' }}>
                      <span className={`lv-badge ${getCategoryBadgeClass(doc.category)}`}>
                        {doc.category}
                      </span>
                      <span className="caption-text">
                        {fileType} • {formatDate(doc.uploadTimestamp)}
                      </span>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span className={`lv-badge ${exp.badgeClass}`}>
                    {exp.shortLabel || exp.label}
                  </span>
                  <Button size="sm" variant="secondary" onClick={() => onPreview(doc)}>
                    <Eye size={14} />
                    View
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
