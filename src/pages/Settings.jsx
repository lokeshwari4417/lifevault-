import React, { useRef, useState } from 'react';
import {
  Sliders,
  Palette,
  HardDrive,
  ShieldCheck,
  Info,
  Download,
  Upload,
  Trash2,
  AlertTriangle,
  RotateCcw,
} from 'lucide-react';
import Button from '../components/common/Button.jsx';
import Badge from '../components/common/Badge.jsx';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import Modal from '../components/common/Modal.jsx';
import { APP_NAME, APP_VERSION, CATEGORIES } from '../utils/constants.js';
import { formatBytes, formatDateTime } from '../utils/formatters.js';
import {
  exportVaultBackup,
  parseAndValidateBackupFile,
  restoreValidatedBackup,
} from '../services/backupService.js';

const SECTIONS = [
  { id: 'general', label: 'General', icon: Sliders },
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'storage', label: 'Storage & Backup', icon: HardDrive },
  { id: 'privacy', label: 'Privacy & Security', icon: ShieldCheck },
  { id: 'about', label: 'About LifeVault', icon: Info },
];

export default function Settings({
  preferences,
  onUpdatePreference,
  onResetPreferences,
  stats,
  realDocumentCount,
  storageEstimate,
  demoMode,
  onToggleDemoMode,
  onRefreshVault,
  onClearEntireVault,
  notify,
}) {
  const [activeTab, setActiveTab] = useState('general');
  const [exportingBackup, setExportingBackup] = useState(false);
  const [pendingBackup, setPendingBackup] = useState(null);
  const [restoreMode, setRestoreMode] = useState('merge');
  const [restoring, setRestoring] = useState(false);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [clearing, setClearing] = useState(false);
  const backupInputRef = useRef(null);

  const handleExportBackup = async () => {
    setExportingBackup(true);
    try {
      const count = await exportVaultBackup();
      notify?.(`Exported backup package containing ${count} document(s).`, 'success');
    } catch (err) {
      notify?.(err?.message || 'Backup export failed.', 'error');
    } finally {
      setExportingBackup(false);
    }
  };

  const handleSelectBackupFile = async (file) => {
    if (!file) return;
    try {
      const validated = await parseAndValidateBackupFile(file);
      setPendingBackup(validated);
    } catch (err) {
      notify?.(err?.message || 'Invalid backup file.', 'error');
    }
  };

  const handleConfirmRestore = async () => {
    if (!pendingBackup) return;
    setRestoring(true);
    try {
      const res = await restoreValidatedBackup(pendingBackup, restoreMode);
      await onRefreshVault();
      setPendingBackup(null);
      notify?.(
        `Restored ${res.restoredCount} document(s)${
          res.skippedCount > 0 ? ` (${res.skippedCount} existing skipped)` : ''
        }.`,
        'success'
      );
    } catch (err) {
      notify?.(err?.message || 'Backup restoration failed.', 'error');
    } finally {
      setRestoring(false);
    }
  };

  const handleConfirmClearVault = async () => {
    setClearing(true);
    try {
      await onClearEntireVault();
      setClearConfirmOpen(false);
      notify?.('All local IndexedDB documents and activities have been deleted.', 'success');
    } catch (err) {
      notify?.(err?.message || 'Failed to clear local vault.', 'error');
    } finally {
      setClearing(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="lv-page-header">
        <div>
          <h2 className="page-heading">Settings</h2>
          <p className="lv-page-subtitle">
            Customize your preferences, manage IndexedDB storage, and export or restore encrypted-free local JSON backups.
          </p>
        </div>
      </div>

      <div className="lv-settings-grid">
        {/* Section Tabs */}
        <div className="lv-card" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 4 }}>
          {SECTIONS.map((sec) => {
            const Icon = sec.icon;
            const active = activeTab === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                className={`lv-nav-item ${active ? 'is-active' : ''}`}
                onClick={() => setActiveTab(sec.id)}
              >
                <Icon size={18} />
                <span>{sec.label}</span>
              </button>
            );
          })}
        </div>

        {/* Active Panel */}
        <div className="lv-card" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {activeTab === 'general' && (
            <>
              <div>
                <h3 className="section-heading">General Settings</h3>
                <p className="supporting-text">Persisted automatically in browser LocalStorage.</p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
                <div className="lv-field">
                  <label className="lv-label" htmlFor="set-display-name">Vault Owner Label</label>
                  <input
                    id="set-display-name"
                    className="lv-input"
                    value={preferences.userDisplayName}
                    onChange={(e) => onUpdatePreference('userDisplayName', e.target.value)}
                    maxLength={40}
                  />
                </div>

                <div className="lv-field">
                  <label className="lv-label" htmlFor="set-default-view">Default Document View</label>
                  <select
                    id="set-default-view"
                    className="lv-select"
                    value={preferences.defaultView}
                    onChange={(e) => onUpdatePreference('defaultView', e.target.value)}
                  >
                    <option value="cards">Card Grid View</option>
                    <option value="table">Table List View</option>
                  </select>
                </div>

                <div className="lv-field">
                  <label className="lv-label" htmlFor="set-default-category">Fallback Default Category</label>
                  <select
                    id="set-default-category"
                    className="lv-select"
                    value={preferences.defaultCategory}
                    onChange={(e) => onUpdatePreference('defaultCategory', e.target.value)}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={preferences.autoRunOcrOnUpload !== false}
                  onChange={(e) => onUpdatePreference('autoRunOcrOnUpload', e.target.checked)}
                />
                <span>Automatically run OCR, classification & date extraction during upload</span>
              </label>

              <div style={{ padding: 16, borderRadius: 12, background: 'var(--bg-primary)', border: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <div>
                  <div style={{ fontWeight: 700 }}>Isolated Demo Mode</div>
                  <div className="caption-text">
                    Preview sample documents in memory without touching or mixing with your real IndexedDB vault.
                  </div>
                </div>
                <Button
                  size="sm"
                  variant={demoMode ? 'primary' : 'secondary'}
                  onClick={() => onToggleDemoMode(!demoMode)}
                >
                  {demoMode ? 'Disable Demo Mode' : 'Enable Demo Mode'}
                </Button>
              </div>
            </>
          )}

          {activeTab === 'appearance' && (
            <>
              <div>
                <h3 className="section-heading">Appearance Preferences</h3>
                <p className="supporting-text">Designed for clarity with a crisp white light theme.</p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
                <div className="lv-field">
                  <label className="lv-label">Theme Preference</label>
                  <div style={{ padding: '10px 14px', borderRadius: 12, border: '1px solid var(--border-color)', background: 'var(--bg-primary)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>Premium Light Theme</span>
                    <Badge variant="purple">Default</Badge>
                  </div>
                </div>

                <div className="lv-field">
                  <label className="lv-label" htmlFor="set-font-size">Typography Scale</label>
                  <select
                    id="set-font-size"
                    className="lv-select"
                    value={preferences.fontSize}
                    onChange={(e) => onUpdatePreference('fontSize', e.target.value)}
                  >
                    <option value="normal">Standard (100%)</option>
                    <option value="comfortable">Comfortable (106%)</option>
                    <option value="large">Large (112%)</option>
                  </select>
                </div>

                <div className="lv-field">
                  <label className="lv-label" htmlFor="set-sidebar">Sidebar Layout</label>
                  <select
                    id="set-sidebar"
                    className="lv-select"
                    value={preferences.sidebarCollapsed ? 'collapsed' : 'expanded'}
                    onChange={(e) => onUpdatePreference('sidebarCollapsed', e.target.value === 'collapsed')}
                  >
                    <option value="expanded">Expanded</option>
                    <option value="collapsed">Collapsed Icons</option>
                  </select>
                </div>
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={preferences.animationsEnabled !== false}
                  onChange={(e) => onUpdatePreference('animationsEnabled', e.target.checked)}
                />
                <span>Enable subtle page transitions and card hover animations</span>
              </label>

              <div>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    onResetPreferences();
                    notify?.('Preferences reset to defaults.', 'info');
                  }}
                >
                  <RotateCcw size={14} />
                  Reset Preferences
                </Button>
              </div>
            </>
          )}

          {activeTab === 'storage' && (
            <>
              <div>
                <h3 className="section-heading">Storage, Backup & Restore</h3>
                <p className="supporting-text">
                  Manage your local IndexedDB vault and export portable backup packages.
                </p>
              </div>

              <div className="lv-alert lv-alert-warning">
                <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <span style={{ fontSize: 14 }}>
                  IndexedDB is <strong>origin-specific</strong> local browser storage, not permanent cloud storage.
                  Documents saved on <code>localhost</code> will not automatically appear on a deployed Vercel domain,
                  and data does not sync across browsers or devices. Clearing site data removes stored files—export
                  regular JSON backups to safeguard or move your vault.
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
                <div style={{ padding: 14, borderRadius: 12, background: 'var(--bg-primary)', border: '1px solid var(--border-color)' }}>
                  <div className="caption-text">Real IndexedDB Documents</div>
                  <div style={{ fontSize: 24, fontWeight: 800, marginTop: 4 }}>{realDocumentCount}</div>
                </div>
                <div style={{ padding: 14, borderRadius: 12, background: 'var(--bg-primary)', border: '1px solid var(--border-color)' }}>
                  <div className="caption-text">Active View Size</div>
                  <div style={{ fontSize: 24, fontWeight: 800, marginTop: 4, color: 'var(--purple-primary)' }}>
                    {formatBytes(stats.totalBytes)}
                  </div>
                </div>
                {storageEstimate?.supported && (
                  <div style={{ padding: 14, borderRadius: 12, background: 'var(--bg-primary)', border: '1px solid var(--border-color)' }}>
                    <div className="caption-text">Browser Quota Used</div>
                    <div style={{ fontSize: 18, fontWeight: 700, marginTop: 6 }}>
                      {formatBytes(storageEstimate.usage)} / {formatBytes(storageEstimate.quota)}
                    </div>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <Button variant="primary" onClick={handleExportBackup} disabled={exportingBackup}>
                  <Download size={16} />
                  {exportingBackup ? 'Exporting Backup...' : 'Export Backup (.json)'}
                </Button>

                <input
                  ref={backupInputRef}
                  type="file"
                  accept=".json,application/json"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    handleSelectBackupFile(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
                <Button variant="secondary" onClick={() => backupInputRef.current?.click()}>
                  <Upload size={16} />
                  Restore from Backup
                </Button>

                <Button
                  variant="danger-soft"
                  onClick={() => setClearConfirmOpen(true)}
                  disabled={realDocumentCount === 0}
                >
                  <Trash2 size={16} />
                  Clear Local Vault Data
                </Button>
              </div>
            </>
          )}

          {activeTab === 'privacy' && (
            <>
              <div>
                <h3 className="section-heading">Privacy & Security Guarantees</h3>
                <p className="supporting-text">Transparent local-first architecture.</p>
              </div>

              <div className="lv-alert lv-alert-success">
                <ShieldCheck size={20} style={{ flexShrink: 0, marginTop: 2 }} />
                <div style={{ fontSize: 14 }}>
                  <strong>No External Document Uploads:</strong> LifeVault processes files, OCR text,
                  classifications, summaries, and SHA-256 hashes strictly in your browser. Nothing is
                  sent to cloud servers or external AI APIs.
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
                <div>• <strong>Unencrypted Local Storage:</strong> Browser IndexedDB stores your document Blobs and metadata locally on this device without built-in cryptographic encryption. Protect your OS account and browser profile accordingly.</div>
                <div>• <strong>Not Official Verification:</strong> LifeVault is a personal document organizer and does not verify document authenticity with government or issuing authorities.</div>
                <div>• <strong>Console & Export Safety:</strong> Extracted OCR text is never logged to the developer console and is excluded from PDF/CSV inventory reports by default.</div>
              </div>
            </>
          )}

          {activeTab === 'about' && (
            <>
              <div>
                <h3 className="section-heading">{APP_NAME}</h3>
                <p className="supporting-text">Version {APP_VERSION} • Smart Personal Document Organizer & Vault</p>
              </div>

              <p style={{ color: 'var(--text-secondary)', lineHeight: 1.65 }}>
                LifeVault is a client-side personal digital locker built with React, Vite, IndexedDB,
                Tesseract.js, PDF.js, Web Crypto API (SHA-256), Chart.js, and jsPDF. It enables private,
                offline-capable document storage, OCR text extraction, rule-based categorization, expiry
                monitoring, duplicate detection, and portable local backups.
              </p>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <Badge variant="purple">React + Vite</Badge>
                <Badge variant="teal">IndexedDB + LocalStorage</Badge>
                <Badge variant="neutral">Tesseract.js OCR</Badge>
                <Badge variant="neutral">PDF.js</Badge>
                <Badge variant="neutral">Web Crypto SHA-256</Badge>
                <Badge variant="neutral">Chart.js & jsPDF</Badge>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Restore Backup Confirmation Modal */}
      <Modal
        isOpen={Boolean(pendingBackup)}
        onClose={() => setPendingBackup(null)}
        title="Confirm Backup Restoration"
        subtitle={
          pendingBackup
            ? `Package contains ${pendingBackup.documentCount} document(s) exported ${formatDateTime(
                pendingBackup.exportedAt
              )}`
            : ''
        }
        footer={
          <>
            <Button variant="secondary" onClick={() => setPendingBackup(null)} disabled={restoring}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleConfirmRestore} disabled={restoring}>
              {restoring ? 'Restoring...' : 'Restore Backup'}
            </Button>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <p className="supporting-text">
            Choose how to restore this validated backup into your local IndexedDB vault:
          </p>

          <label style={{ display: 'flex', gap: 10, padding: 12, borderRadius: 12, border: '1px solid var(--border-color)', cursor: 'pointer' }}>
            <input
              type="radio"
              name="restoreMode"
              value="merge"
              checked={restoreMode === 'merge'}
              onChange={() => setRestoreMode('merge')}
            />
            <div>
              <strong>Merge & Keep Existing (Recommended)</strong>
              <div className="caption-text">Adds missing documents from backup without overwriting existing records.</div>
            </div>
          </label>

          <label style={{ display: 'flex', gap: 10, padding: 12, borderRadius: 12, border: '1px solid var(--border-color)', cursor: 'pointer' }}>
            <input
              type="radio"
              name="restoreMode"
              value="replace"
              checked={restoreMode === 'replace'}
              onChange={() => setRestoreMode('replace')}
            />
            <div>
              <strong style={{ color: 'var(--danger)' }}>Replace Entire Local Vault</strong>
              <div className="caption-text">Clears current IndexedDB documents and restores only the backup contents.</div>
            </div>
          </label>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={clearConfirmOpen}
        onClose={() => setClearConfirmOpen(false)}
        onConfirm={handleConfirmClearVault}
        loading={clearing}
        title="Clear All Local Application Data?"
        message={`This will permanently delete all ${realDocumentCount} document(s) and activity logs from browser IndexedDB storage. Export a backup first if you want to keep a copy.`}
        confirmLabel="Delete All Local Data"
      />
    </div>
  );
}
