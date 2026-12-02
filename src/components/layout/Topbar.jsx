import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  HardDrive,
  Menu,
  Search,
  Sun,
  User,
  Settings,
  Download,
  ShieldCheck,
  AlertTriangle,
  X,
} from 'lucide-react';
import { formatBytes, formatDate } from '../../utils/formatters.js';

export default function Topbar({
  pageTitle,
  globalQuery,
  onGlobalSearchChange,
  onGlobalSearchSubmit,
  onOpenMobileMenu,
  stats,
  expiryAlerts,
  preferences,
  demoMode,
  onToggleDemoMode,
  onNavigate,
  onOpenStorageModal,
  onOpenPrivacyModal,
}) {
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const initials = (preferences.userDisplayName || 'VO')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('') || 'LV';

  return (
    <header className="lv-topbar">
      <div className="lv-topbar-left">
        <button
          type="button"
          className="lv-icon-btn lv-mobile-menu-btn"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <h1 className="lv-topbar-title">{pageTitle}</h1>
          {demoMode && (
            <span className="lv-badge lv-badge-warning">Demo Mode</span>
          )}
        </div>
      </div>

      <form
        className="lv-topbar-search"
        onSubmit={(e) => {
          e.preventDefault();
          onGlobalSearchSubmit?.();
        }}
      >
        <Search size={17} className="lv-topbar-search-icon" />
        <input
          type="search"
          aria-label="Global document search"
          placeholder="Search documents, OCR text, categories..."
          value={globalQuery}
          onChange={(e) => onGlobalSearchChange(e.target.value)}
        />
        {globalQuery && (
          <button
            type="button"
            onClick={() => onGlobalSearchChange('')}
            aria-label="Clear search"
            style={{
              position: 'absolute',
              right: 10,
              top: '50%',
              transform: 'translateY(-50%)',
              border: 'none',
              background: 'transparent',
              color: 'var(--text-muted)',
              display: 'flex',
              padding: 2,
            }}
          >
            <X size={15} />
          </button>
        )}
      </form>

      <div className="lv-topbar-actions">
        <button
          type="button"
          className="lv-storage-chip"
          onClick={onOpenStorageModal}
          title="View IndexedDB storage status"
          style={{ cursor: 'pointer' }}
        >
          <HardDrive size={16} style={{ color: 'var(--purple-deep)' }} />
          <span>{formatBytes(stats.totalBytes)}</span>
        </button>

        {/* Notifications Dropdown */}
        <div className="lv-dropdown" ref={notifRef}>
          <button
            type="button"
            className="lv-icon-btn"
            aria-label="Expiry & vault notifications"
            onClick={() => setNotifOpen((o) => !o)}
            style={{ position: 'relative' }}
          >
            <Bell size={18} />
            {expiryAlerts.length > 0 && <span className="lv-notif-dot" />}
          </button>

          {notifOpen && (
            <div className="lv-dropdown-menu" style={{ width: 320 }}>
              <div style={{ padding: '8px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: 13.5 }}>In-App Expiry Reminders</strong>
                <span className="lv-badge lv-badge-purple">{expiryAlerts.length}</span>
              </div>
              <div className="lv-dropdown-divider" />
              {expiryAlerts.length === 0 ? (
                <div style={{ padding: '14px 12px', fontSize: 13, color: 'var(--text-secondary)' }}>
                  No expired or soon-to-expire documents (within 30 days).
                </div>
              ) : (
                <div style={{ maxHeight: 260, overflowY: 'auto' }}>
                  {expiryAlerts.slice(0, 6).map(({ doc, status }) => (
                    <button
                      key={doc.id}
                      type="button"
                      className="lv-dropdown-item"
                      onClick={() => {
                        setNotifOpen(false);
                        onNavigate('calendar');
                      }}
                      style={{ alignItems: 'flex-start' }}
                    >
                      <AlertTriangle
                        size={16}
                        style={{
                          color: status.code === 'expired' || status.code === 'expiring_7' ? 'var(--danger)' : 'var(--warning)',
                          marginTop: 2,
                          flexShrink: 0,
                        }}
                      />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {doc.displayName}
                        </div>
                        <div className="caption-text">
                          {status.label} • {formatDate(doc.confirmedExpiryDate)}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
              <div className="lv-dropdown-divider" />
              <button
                type="button"
                className="lv-dropdown-item"
                onClick={() => {
                  setNotifOpen(false);
                  onNavigate('calendar');
                }}
              >
                <span style={{ color: 'var(--purple-primary)', fontWeight: 600 }}>
                  Open Expiry Calendar
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Profile / Theme Menu */}
        <div className="lv-dropdown" ref={profileRef}>
          <button
            type="button"
            className="lv-avatar-btn"
            onClick={() => setProfileOpen((o) => !o)}
            aria-label="Profile and theme menu"
          >
            <span className="lv-avatar-circle">{initials}</span>
            <span className="lv-avatar-name">{preferences.userDisplayName || 'Vault Owner'}</span>
          </button>

          {profileOpen && (
            <div className="lv-dropdown-menu" style={{ width: 250 }}>
              <div style={{ padding: '8px 12px' }}>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{preferences.userDisplayName}</div>
                <div className="caption-text">Local Browser Vault • Offline-First</div>
              </div>
              <div className="lv-dropdown-divider" />
              <div className="lv-dropdown-item" style={{ cursor: 'default', justifyContent: 'space-between' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Sun size={16} style={{ color: 'var(--warning)' }} />
                  Theme
                </span>
                <span className="lv-badge lv-badge-purple">Light Default</span>
              </div>
              <button
                type="button"
                className="lv-dropdown-item"
                onClick={() => {
                  setProfileOpen(false);
                  onToggleDemoMode(!demoMode);
                }}
              >
                <User size={16} />
                <span>{demoMode ? 'Exit Demo Mode' : 'Preview Demo Mode'}</span>
              </button>
              <button
                type="button"
                className="lv-dropdown-item"
                onClick={() => {
                  setProfileOpen(false);
                  onNavigate('settings');
                }}
              >
                <Settings size={16} />
                <span>Vault Settings</span>
              </button>
              <button
                type="button"
                className="lv-dropdown-item"
                onClick={() => {
                  setProfileOpen(false);
                  onNavigate('settings');
                }}
              >
                <Download size={16} />
                <span>Backup & Restore</span>
              </button>
              <button
                type="button"
                className="lv-dropdown-item"
                onClick={() => {
                  setProfileOpen(false);
                  onOpenPrivacyModal();
                }}
              >
                <ShieldCheck size={16} style={{ color: 'var(--sage-deep)' }} />
                <span>Privacy & Security Info</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
