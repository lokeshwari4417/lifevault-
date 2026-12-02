import React, { useState } from 'react';
import { CopyCheck, Eye, Trash2, ShieldCheck, Info } from 'lucide-react';
import Button from '../components/common/Button.jsx';
import Badge from '../components/common/Badge.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import { formatBytes, formatDateTime, getCategoryBadgeClass } from '../utils/formatters.js';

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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="lv-page-header">
        <div>
          <h2 className="page-heading">Duplicate Document Finder</h2>
          <p className="lv-page-subtitle">
            Detects exact byte-identical files using Web Crypto API SHA-256 cryptographic digests.
          </p>
        </div>
      </div>

      <div className="lv-alert lv-alert-info">
        <Info size={18} style={{ flexShrink: 0, marginTop: 2, color: 'var(--purple-primary)' }} />
        <span style={{ fontSize: 13.5 }}>
          <strong>Exact SHA-256 Matching Only:</strong> LifeVault compares cryptographic SHA-256 file
          hashes to identify exact duplicate files even if they were uploaded with different filenames.
          Visually similar scans with different file bytes are treated as separate files. No copies are
          deleted automatically without your confirmation.
        </span>
      </div>

      {/* Summary Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 16 }}>
        <div className="lv-card" style={{ padding: 18 }}>
          <div className="caption-text">Duplicate Groups</div>
          <div style={{ fontSize: 28, fontWeight: 800, marginTop: 4 }}>{stats.duplicateGroupCount}</div>
        </div>
        <div className="lv-card" style={{ padding: 18 }}>
          <div className="caption-text">Redundant Duplicate Copies</div>
          <div style={{ fontSize: 28, fontWeight: 800, marginTop: 4, color: 'var(--warning)' }}>
            {stats.duplicateFilesCount}
          </div>
        </div>
        <div className="lv-card" style={{ padding: 18 }}>
          <div className="caption-text">Reclaimable Local Space</div>
          <div style={{ fontSize: 28, fontWeight: 800, marginTop: 4, color: 'var(--purple-primary)' }}>
            {formatBytes(totalWasted)}
          </div>
        </div>
      </div>

      {duplicateGroups.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="No Exact Duplicates Found"
          description="Every document in your local vault has a unique SHA-256 file hash."
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {duplicateGroups.map((group, idx) => (
            <div key={group.hash} className="lv-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <CopyCheck size={20} style={{ color: 'var(--purple-primary)' }} />
                  <div>
                    <h3 className="card-heading">Duplicate Group #{idx + 1}</h3>
                    <span className="caption-text">
                      SHA-256: <code>{group.hash.slice(0, 20)}...</code>
                    </span>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <Badge variant="warning">{group.count} identical files</Badge>
                  <Badge variant="purple">Reclaimable: {formatBytes(group.wastedBytes)}</Badge>
                </div>
              </div>

              <div className="lv-table-wrap">
                <table className="lv-table">
                  <thead>
                    <tr>
                      <th>Role</th>
                      <th>Document Title & Filename</th>
                      <th>Category</th>
                      <th>Size</th>
                      <th>Uploaded</th>
                      <th>Hash Status</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {group.all.map((doc, rowIdx) => {
                      const isOriginal = rowIdx === 0;
                      return (
                        <tr key={doc.id}>
                          <td>
                            <Badge variant={isOriginal ? 'success' : 'warning'}>
                              {isOriginal ? 'Original' : 'Duplicate Copy'}
                            </Badge>
                          </td>
                          <td>
                            <div style={{ fontWeight: 700 }}>{doc.displayName}</div>
                            <div className="caption-text">{doc.originalFileName}</div>
                          </td>
                          <td>
                            <span className={`lv-badge ${getCategoryBadgeClass(doc.category)}`}>
                              {doc.category}
                            </span>
                          </td>
                          <td>{formatBytes(doc.fileSize)}</td>
                          <td>{formatDateTime(doc.uploadTimestamp)}</td>
                          <td>
                            <Badge variant="teal">Exact SHA-256 Match</Badge>
                          </td>
                          <td>
                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                              <Button size="sm" variant="secondary" onClick={() => onPreviewDocument(doc)}>
                                <Eye size={14} />
                                View
                              </Button>
                              {!isOriginal && (
                                <Button
                                  size="sm"
                                  variant="danger-soft"
                                  onClick={() => setDeleteTarget(doc)}
                                >
                                  <Trash2 size={14} />
                                  Delete Copy
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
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
