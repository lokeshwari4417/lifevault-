import React, { useState } from 'react';
import { CopyCheck, Eye, Trash2, ShieldCheck, Info, Download, FileText } from 'lucide-react';
import Button from '../components/common/Button.jsx';
import Badge from '../components/common/Badge.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import { formatBytes, formatDateTime, getCategoryBadgeClass, getShortFileType } from '../utils/formatters.js';
import { downloadOriginalDocument } from '../services/documentService.js';

export default function DuplicateFinder({
  duplicateGroups,
  stats,
  onPreviewDocument,
  onDeleteDocument,
  notify,
}) {
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const totalWasted = duplicateGroups.reduce((sum, g) => sum + g.wastedBytes, 0);

  const handleDownload = (doc) => {
    try {
      downloadOriginalDocument(doc);
      notify?.(`Downloaded "${doc.originalFileName}".`, 'success');
    } catch (err) {
      notify?.(err?.message || 'Unable to download file.', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await onDeleteDocument(deleteTarget.id);
      notify?.(`Deleted duplicate copy "${deleteTarget.displayName}".`, 'success');
      setDeleteTarget(null);
    } catch (err) {
      notify?.(err?.message || 'Failed to delete duplicate file.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div className="lv-page-header">
        <div>
          <h2 className="page-heading">Duplicate Document Finder</h2>
          <p className="lv-page-subtitle">
            Compare exact byte-identical files identified via Web Crypto API SHA-256 cryptographic hashing.
          </p>
        </div>
      </div>

      <div className="lv-alert lv-alert-info">
        <Info size={18} style={{ flexShrink: 0, marginTop: 2, color: 'var(--purple-deep)' }} />
        <span style={{ fontSize: 14 }}>
          <strong>Exact SHA-256 Matching:</strong> LifeVault compares cryptographic SHA-256 file
          digests to detect identical copies even when uploaded under different filenames. No copies
          are deleted automatically without your confirmation.
        </span>
      </div>

      {/* Summary Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
        <div className="lv-card" style={{ padding: 20 }}>
          <div className="caption-text">Duplicate Groups</div>
          <div style={{ fontSize: 32, fontWeight: 800, marginTop: 4 }}>{stats.duplicateGroupCount}</div>
        </div>
        <div className="lv-card" style={{ padding: 20 }}>
          <div className="caption-text">Redundant Duplicate Copies</div>
          <div style={{ fontSize: 32, fontWeight: 800, marginTop: 4, color: 'var(--peach-deep)' }}>
            {stats.duplicateFilesCount}
          </div>
        </div>
        <div className="lv-card" style={{ padding: 20 }}>
          <div className="caption-text">Reclaimable Local Space</div>
          <div style={{ fontSize: 32, fontWeight: 800, marginTop: 4, color: 'var(--purple-deep)' }}>
            {formatBytes(totalWasted)}
          </div>
        </div>
      </div>

      {duplicateGroups.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="No Exact Duplicates Found"
          description="Every document in your local vault has a unique SHA-256 cryptographic hash."
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {duplicateGroups.map((group, idx) => (
            <div key={group.hash} className="lv-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: 14,
                      background: 'var(--purple-soft)',
                      color: 'var(--purple-deep)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <CopyCheck size={20} />
                  </div>
                  <div>
                    <h3 className="card-heading">Duplicate Group #{idx + 1}</h3>
                    <span className="caption-text">
                      SHA-256 Digest: <code>{group.hash.slice(0, 24)}...</code>
                    </span>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <Badge variant="peach">{group.count} identical files</Badge>
                  <Badge variant="lavender">Reclaimable: {formatBytes(group.wastedBytes)}</Badge>
                </div>
              </div>

              {/* Comparison Cards Grid */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
                  gap: 14,
                }}
              >
                {group.all.map((doc, rowIdx) => {
                  const isOriginal = rowIdx === 0;
                  const shortType = getShortFileType(doc.mimeType, doc.originalFileName);
                  return (
                    <div
                      key={doc.id}
                      style={{
                        padding: 18,
                        borderRadius: 16,
                        border: isOriginal ? '1.5px solid #CFE6DB' : '1.5px solid #F2D7BA',
                        background: isOriginal ? '#F7FCF9' : '#FFFBF6',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 12,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <Badge variant={isOriginal ? 'sage' : 'peach'}>
                          {isOriginal ? 'Original Copy' : 'Exact Duplicate'}
                        </Badge>
                        <Badge variant="sage">SHA-256 Match</Badge>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div
                          style={{
                            width: 52,
                            height: 52,
                            borderRadius: 12,
                            overflow: 'hidden',
                            background: '#FFFFFF',
                            border: '1px solid var(--border-color)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          {doc.thumbnailDataUrl ? (
                            <img src={doc.thumbnailDataUrl} alt={doc.displayName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          ) : (
                            <FileText size={22} style={{ color: 'var(--purple-deep)' }} />
                          )}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: 15.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {doc.displayName}
                          </div>
                          <div className="caption-text" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {doc.originalFileName}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <span className={`lv-badge ${getCategoryBadgeClass(doc.category)}`}>{doc.category}</span>
                        <Badge variant="neutral">{shortType} • {formatBytes(doc.fileSize)}</Badge>
                      </div>

                      <div className="caption-text">
                        Uploaded: {formatDateTime(doc.uploadTimestamp)}
                      </div>

                      <div style={{ display: 'flex', gap: 8, marginTop: 'auto', paddingTop: 6, flexWrap: 'wrap' }}>
                        <Button size="sm" variant="secondary" onClick={() => onPreviewDocument(doc)}>
                          <Eye size={14} />
                          View
                        </Button>
                        <Button size="sm" variant="secondary" onClick={() => handleDownload(doc)}>
                          <Download size={14} />
                          Download
                        </Button>
                        {!isOriginal && (
                          <Button
                            size="sm"
                            variant="danger-soft"
                            onClick={() => setDeleteTarget(doc)}
                          >
                            <Trash2 size={14} />
                            Delete
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title="Delete Duplicate Document?"
        message={`Are you sure you want to delete the duplicate copy "${deleteTarget?.displayName}" (${deleteTarget?.originalFileName})? The original copy will remain safely stored.`}
        confirmLabel="Delete Duplicate"
      />
    </div>
  );
}
