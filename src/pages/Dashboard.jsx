import React from 'react';
import {
  FileStack,
  FolderKanban,
  Clock,
  AlertOctagon,
  HardDrive,
  CopyCheck,
  UploadCloud,
  ShieldCheck,
  AlertTriangle,
  Sparkles,
  Compass,
} from 'lucide-react';
import Button from '../components/common/Button.jsx';
import StatCard from '../components/common/StatCard.jsx';
import CategoryChart from '../components/dashboard/CategoryChart.jsx';
import CategoryGalleryCard from '../components/dashboard/CategoryGalleryCard.jsx';
import ExpiryOverviewCard from '../components/dashboard/ExpiryOverviewCard.jsx';
import RecentDocumentsCard from '../components/dashboard/RecentDocumentsCard.jsx';
import ActivityFeedCard from '../components/dashboard/ActivityFeedCard.jsx';
import QuickActionsCard from '../components/dashboard/QuickActionsCard.jsx';
import { formatBytes } from '../utils/formatters.js';

export default function Dashboard({
  documents,
  activities,
  stats,
  expiryAlerts,
  demoMode,
  onToggleDemoMode,
  onNavigate,
  onSelectCategory,
  onPreviewDocument,
  onEditDocument,
  onTogglePinDocument,
  onDownloadDocument,
}) {
  const urgentCount = stats.expiredCount + stats.expiring7Count;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Editorial Welcome Hero */}
      <section className="lv-hero-banner">
        <div className="lv-hero-content">
          <div className="lv-hero-eyebrow">
            <ShieldCheck size={15} />
            100% Browser-Local Privacy Vault
          </div>
          <h2 className="main-heading" style={{ marginBottom: 12 }}>
            Your Documents, Beautifully Organized.
          </h2>
          <p className="supporting-text" style={{ fontSize: 17, maxWidth: 580 }}>
            One secure space for everything important in your life. Scan, categorize, monitor
            expiries, and search your personal files locally in your browser without cloud uploads.
          </p>

          <div className="lv-hero-actions">
            <Button variant="primary" size="lg" onClick={() => onNavigate('upload')}>
              <UploadCloud size={19} />
              Upload Document
            </Button>
            <Button variant="secondary" size="lg" onClick={() => onNavigate('documents')}>
              <Compass size={19} />
              Explore Documents
            </Button>
            {documents.length === 0 && !demoMode && (
              <Button variant="ghost" size="lg" onClick={() => onToggleDemoMode(true)}>
                <Sparkles size={18} />
                Try Demo Mode
              </Button>
            )}
            {demoMode && (
              <Button variant="secondary" size="lg" onClick={() => onToggleDemoMode(false)}>
                Exit Demo Mode
              </Button>
            )}
          </div>
        </div>

        {/* Original Editorial SVG Visual */}
        <div className="lv-hero-illustration" aria-hidden="true">
          <svg width="260" height="200" viewBox="0 0 260 200" fill="none">
            <circle cx="148" cy="100" r="82" fill="#F0E9FA" />
            <circle cx="204" cy="56" r="34" fill="#FEF4EB" />
            <circle cx="72" cy="148" r="28" fill="#FDF0F2" />
            <rect x="44" y="42" width="112" height="132" rx="20" transform="rotate(-6 44 42)" fill="#FFFFFF" stroke="#EEE8E5" strokeWidth="2" />
            <rect x="64" y="64" width="66" height="10" rx="5" transform="rotate(-6 64 64)" fill="#F0E9FA" />
            <rect x="67" y="84" width="48" height="8" rx="4" transform="rotate(-6 67 84)" fill="#F2BE91" />
            <rect x="96" y="28" width="120" height="140" rx="22" fill="#FFFFFF" stroke="#E4D7F6" strokeWidth="2" />
            <rect x="114" y="48" width="84" height="52" rx="12" fill="url(#lv-hero-card)" />
            <rect x="114" y="114" width="74" height="10" rx="5" fill="#292638" fillOpacity="0.82" />
            <rect x="114" y="132" width="54" height="8" rx="4" fill="#91B9A8" />
            <circle cx="192" cy="136" r="14" fill="#F0E9FA" />
            <path d="M187 136L190.5 139.5L197 133" stroke="#7653B6" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            <defs>
              <linearGradient id="lv-hero-card" x1="114" y1="48" x2="198" y2="100" gradientUnits="userSpaceOnUse">
                <stop stopColor="#9675D4" />
                <stop offset="0.6" stopColor="#E9A0AD" />
                <stop offset="1" stopColor="#F2BE91" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </section>

      {/* Local In-App Reminder Alert */}
      {urgentCount > 0 && (
        <div
          className="lv-alert lv-alert-warning"
          style={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <AlertTriangle size={20} style={{ color: 'var(--peach-deep)', flexShrink: 0 }} />
            <div>
              <strong>Local Expiry Reminder:</strong> You have {stats.expiredCount} expired document(s) and{' '}
              {stats.expiring7Count} expiring within 7 days ({expiryAlerts.length} total alerts within 30 days).
            </div>
          </div>
          <Button size="sm" variant="secondary" onClick={() => onNavigate('calendar')}>
            Review Calendar
          </Button>
        </div>
      )}

      {/* 6 Animated Statistics Cards (No blue dominance) */}
      <section className="lv-stats-grid" aria-label="Vault statistics">
        <StatCard
          label="Total Documents"
          value={stats.totalDocuments}
          icon={FileStack}
          accentBg="var(--purple-soft)"
          accentColor="var(--purple-deep)"
          hint="Stored in IndexedDB"
          onClick={() => onNavigate('documents')}
        />
        <StatCard
          label="Storage Used"
          value={formatBytes(stats.totalBytes)}
          icon={HardDrive}
          accentBg="var(--sage-soft)"
          accentColor="var(--sage-deep)"
          hint="Local browser bytes"
          onClick={() => onNavigate('settings')}
        />
        <StatCard
          label="Expiring Soon"
          value={stats.expiringSoonCount}
          icon={Clock}
          accentBg="var(--peach-soft)"
          accentColor="var(--peach-deep)"
          hint="Within 30 days"
          onClick={() => onNavigate('calendar')}
        />
        <StatCard
          label="Expired Documents"
          value={stats.expiredCount}
          icon={AlertOctagon}
          accentBg="var(--rose-soft)"
          accentColor="var(--rose-deep)"
          hint="Needs renewal"
          onClick={() => onNavigate('calendar')}
        />
        <StatCard
          label="Categories"
          value={stats.totalCategories}
          icon={FolderKanban}
          accentBg="var(--purple-soft)"
          accentColor="var(--purple-deep)"
          hint="Active collections"
          onClick={() => onNavigate('documents')}
        />
        <StatCard
          label="Duplicate Documents"
          value={stats.duplicateFilesCount}
          icon={CopyCheck}
          accentBg="var(--peach-soft)"
          accentColor="var(--peach-deep)"
          hint={`${stats.duplicateGroupCount} SHA-256 group(s)`}
          onClick={() => onNavigate('duplicates')}
        />
      </section>

      {/* Visual Category Gallery */}
      <CategoryGalleryCard
        documents={documents}
        onSelectCategory={onSelectCategory}
      />

      {/* Primary Editorial Grid: Recent Documents + Analytics Preview */}
      <section className="lv-dashboard-grid">
        <RecentDocumentsCard
          documents={documents}
          onPreview={onPreviewDocument}
          onEdit={onEditDocument}
          onTogglePin={onTogglePinDocument}
          onDownload={onDownloadDocument}
          onViewAll={() => onNavigate('documents')}
        />
        <CategoryChart documents={documents} />
      </section>

      {/* Secondary Row: Expiry Overview + Quick Actions + Activity */}
      <section className="lv-dashboard-secondary-grid">
        <ExpiryOverviewCard
          stats={stats}
          onOpenCalendar={() => onNavigate('calendar')}
        />
        <QuickActionsCard onNavigate={onNavigate} />
        <ActivityFeedCard activities={activities} />
      </section>
    </div>
  );
}
