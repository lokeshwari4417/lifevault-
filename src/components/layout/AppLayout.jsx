import React, { useState } from 'react';
import Sidebar from './Sidebar.jsx';
import Topbar from './Topbar.jsx';
import StorageInfoModal from './StorageInfoModal.jsx';
import HelpPrivacyModal from './HelpPrivacyModal.jsx';
import { NAV_ITEMS } from '../../utils/constants.js';

export default function AppLayout({
  activePage,
  onNavigate,
  globalQuery,
  onGlobalSearchChange,
  onGlobalSearchSubmit,
  preferences,
  onUpdatePreference,
  stats,
  storageEstimate,
  expiryAlerts,
  demoMode,
  onToggleDemoMode,
  children,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [storageModalOpen, setStorageModalOpen] = useState(false);
  const [infoModalMode, setInfoModalMode] = useState(null);

  const currentNav = NAV_ITEMS.find((n) => n.id === activePage);
  const pageTitle = currentNav ? currentNav.label : 'Dashboard';

  return (
    <div className="lv-shell">
      <div
        className={`lv-mobile-backdrop ${mobileOpen ? 'is-open' : ''}`}
        onClick={() => setMobileOpen(false)}
      />

      <Sidebar
        activePage={activePage}
        onNavigate={onNavigate}
        collapsed={Boolean(preferences.sidebarCollapsed)}
        onToggleCollapse={() =>
          onUpdatePreference('sidebarCollapsed', !preferences.sidebarCollapsed)
        }
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        stats={stats}
        expiryAlertCount={expiryAlerts.length}
        onOpenStorageModal={() => setStorageModalOpen(true)}
        onOpenHelpModal={() => setInfoModalMode('help')}
        onOpenPrivacyModal={() => setInfoModalMode('privacy')}
      />

      <div className="lv-main-wrap">
        <Topbar
          pageTitle={pageTitle}
          globalQuery={globalQuery}
          onGlobalSearchChange={onGlobalSearchChange}
          onGlobalSearchSubmit={onGlobalSearchSubmit}
          onOpenMobileMenu={() => setMobileOpen(true)}
          stats={stats}
          expiryAlerts={expiryAlerts}
          preferences={preferences}
          demoMode={demoMode}
          onToggleDemoMode={onToggleDemoMode}
          onNavigate={onNavigate}
          onOpenStorageModal={() => setStorageModalOpen(true)}
          onOpenPrivacyModal={() => setInfoModalMode('privacy')}
        />

        <main className="lv-content">
          <div key={activePage} className="animate-page-enter">
            {children}
          </div>
        </main>
      </div>

      <StorageInfoModal
        isOpen={storageModalOpen}
        onClose={() => setStorageModalOpen(false)}
        stats={stats}
        storageEstimate={storageEstimate}
        onGoToBackup={() => onNavigate('settings')}
      />

      <HelpPrivacyModal
        mode={infoModalMode}
        onClose={() => setInfoModalMode(null)}
      />
    </div>
  );
}
