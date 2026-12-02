import React from 'react';
import {
  LayoutDashboard,
  FolderLock,
  UploadCloud,
  ScanText,
  Search,
  CalendarClock,
  CopyCheck,
  BarChart3,
  Settings,
  ShieldCheck,
  HardDrive,
  HelpCircle,
  Lock,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import { NAV_ITEMS } from '../../utils/constants.js';
import { formatBytes } from '../../utils/formatters.js';

const ICONS = {
  LayoutDashboard,
  FolderLock,
  UploadCloud,
  ScanText,
  Search,
  CalendarClock,
  CopyCheck,
  BarChart3,
  Settings,
};

export default function Sidebar({
  activePage,
  onNavigate,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  stats,
  expiryAlertCount,
  onOpenStorageModal,
  onOpenHelpModal,
  onOpenPrivacyModal,
}) {
  return (
    <aside
      className={`lv-sidebar ${collapsed ? 'is-collapsed' : ''} ${
        mobileOpen ? 'is-mobile-open' : ''
      }`}
      aria-label="Main navigation"
    >
      <div className="lv-sidebar-brand">
        <div className="lv-logo-wrap">
          <div className="lv-logo-mark" aria-hidden="true">
            <ShieldCheck size={20} />
          </div>
          <div className="lv-logo-text">
            <span className="lv-logo-title">LifeVault</span>
            <span className="lv-logo-sub">Local Vault</span>
          </div>
        </div>

        <button
          type="button"
          className="lv-icon-btn lv-desktop-collapse-btn"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          style={{ width: 32, height: 32 }}
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>

        {mobileOpen && (
          <button
            type="button"
            className="lv-icon-btn lv-mobile-menu-btn"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            style={{ width: 32, height: 32 }}
          >
            <X size={16} />
          </button>
        )}
      </div>

      <nav className="lv-sidebar-nav">
        {NAV_ITEMS.map((item) => {
          const Icon = ICONS[item.icon] || LayoutDashboard;
          const isActive = activePage === item.id;
          let badge = null;
          let badgeAlert = false;

          if (item.id === 'documents' && stats.totalDocuments > 0) {
            badge = stats.totalDocuments;
          } else if (item.id === 'calendar' && expiryAlertCount > 0) {
            badge = expiryAlertCount;
            badgeAlert = true;
          } else if (item.id === 'duplicates' && stats.duplicateFilesCount > 0) {
            badge = stats.duplicateFilesCount;
            badgeAlert = true;
          }

          return (
            <button
              key={item.id}
              type="button"
              className={`lv-nav-item ${isActive ? 'is-active' : ''}`}
              onClick={() => {
                onNavigate(item.id);
                onCloseMobile?.();
              }}
              title={collapsed ? item.label : undefined}
            >
              <Icon size={19} style={{ flexShrink: 0 }} />
              <span className="lv-nav-label">{item.label}</span>
              {badge !== null && (
                <span className={`lv-nav-badge ${badgeAlert ? 'lv-nav-badge-alert' : ''}`}>
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="lv-sidebar-footer">
        <button
          type="button"
          className="lv-storage-pill"
          onClick={onOpenStorageModal}
          title="Storage Information"
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 12,
                background: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--purple-deep)',
                flexShrink: 0,
              }}
            >
              <HardDrive size={18} />
            </div>
            <div className="lv-storage-box-detail" style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 700 }}>
                <span>Local Vault</span>
                <span style={{ color: 'var(--purple-deep)' }}>{formatBytes(stats.totalBytes)}</span>
              </div>
              <div className="caption-text" style={{ marginTop: 2 }}>
                {stats.totalDocuments} doc{stats.totalDocuments === 1 ? '' : 's'} stored
              </div>
            </div>
          </div>
        </button>

        <button
          type="button"
          className="lv-nav-item"
          onClick={onOpenHelpModal}
          title={collapsed ? 'Help & Support' : undefined}
        >
          <HelpCircle size={18} style={{ flexShrink: 0 }} />
          <span className="lv-nav-label">Help & Support</span>
        </button>

        <button
          type="button"
          className="lv-nav-item"
          onClick={onOpenPrivacyModal}
          title={collapsed ? 'Privacy Information' : undefined}
        >
          <Lock size={18} style={{ flexShrink: 0, color: 'var(--sage-deep)' }} />
          <span className="lv-nav-label">Privacy Info</span>
        </button>
      </div>
    </aside>
  );
}
