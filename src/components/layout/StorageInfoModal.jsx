import React from 'react';
import { HardDrive, AlertTriangle, Download } from 'lucide-react';
import Modal from '../common/Modal.jsx';
import Button from '../common/Button.jsx';
import { formatBytes } from '../../utils/formatters.js';

export default function StorageInfoModal({
  isOpen,
  onClose,
  stats,
  storageEstimate,
  onGoToBackup,
}) {
  const pct =
    storageEstimate?.supported && storageEstimate.quota > 0
      ? Math.min(100, Math.round((storageEstimate.usage / storageEstimate.quota) * 1000) / 10)
      : null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Local Storage Information"
      subtitle="Browser IndexedDB storage status and backup recommendation"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              onClose();
              onGoToBackup();
            }}
          >
            <Download size={16} />
            Backup & Storage Settings
          </Button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            gap: 12,
          }}
        >
          <div style={{ padding: 14, borderRadius: 12, background: 'var(--bg-primary)', border: '1px solid var(--border-color)' }}>
            <div className="caption-text">Documents Stored</div>
            <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>{stats.totalDocuments}</div>
          </div>
          <div style={{ padding: 14, borderRadius: 12, background: 'var(--bg-primary)', border: '1px solid var(--border-color)' }}>
            <div className="caption-text">Document File Bytes</div>
            <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4, color: 'var(--purple-primary)' }}>
              {formatBytes(stats.totalBytes)}
            </div>
          </div>
        </div>

        {storageEstimate?.supported && (
          <div style={{ padding: 16, borderRadius: 12, border: '1px solid var(--border-color)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 600, fontSize: 14 }}>
                <HardDrive size={16} style={{ color: 'var(--sage-deep)' }} />
                Browser Origin Storage Quota
              </span>
              <span className="supporting-text">
                {formatBytes(storageEstimate.usage)} / {formatBytes(storageEstimate.quota)} ({pct}%)
              </span>
            </div>
            <div className="lv-progress-track">
              <div className="lv-progress-fill" style={{ width: `${Math.max(2, pct || 0)}%` }} />
            </div>
          </div>
        )}

        <div className="lv-alert lv-alert-warning">
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div style={{ fontSize: 13.5, lineHeight: 1.55 }}>
            <strong>Important:</strong> IndexedDB is <strong>origin-specific</strong> local browser storage, not permanent cloud storage.
            Documents saved on one URL (for example <code>localhost</code>) or browser will not automatically appear on a deployed domain or another device.
            Export regular JSON backups from Settings to safeguard or transfer your vault.
          </div>
        </div>
      </div>
    </Modal>
  );
}
