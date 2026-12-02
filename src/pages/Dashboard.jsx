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
} from 'lucide-react';
import Button from '../components/common/Button.jsx';
import StatCard from '../components/common/StatCard.jsx';
import CategoryChart from '../components/dashboard/CategoryChart.jsx';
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
  onPreviewDocument,
}) {
  const urgentCount = stats.expiredCount + stats.expiring7Count;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* Welcome Banner */}
      <section className="lv-hero-banner">
        <div className="lv-hero-content">
          <div className="lv-hero-eyebrow">
            <ShieldCheck size={15} />
            100% Browser-Local Privacy Vault
          </div>
          <h2 className="main-heading" style={{ marginBottom: 10 }}>
            Your Documents. Organized. Protected. Accessible.
          </h2>
          <p className="supporting-text" style={{ fontSize: 15.5, maxWidth: 600 }}>
            Upload personal IDs, certificates, policies, bills, and medical records. Every OCR
            scan, SHA-256 duplicate check, expiry extraction, and summary runs locally inside
            your browser without uploading files to external servers.
          </p>
        </div>

        <div className="lv-hero-actions">
          <Button variant="primary" size="lg" onClick={() => onNavigate('upload')}>
            <UploadCloud size={19} />
            Upload Document
          </Button>
          {documents.length === 0 && !demoMode && (
            <Button variant="secondary" size="lg" onClick={() => onToggleDemoMode(true)}>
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
      </section>

      {/* Local In-App Reminder Alert */}
      {urgentCount > 0 && (
        <div className="lv-alert lv-alert-warning" style={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <AlertTriangle size={20} style={{ color: 'var(--warning)', flexShrink: 0 }} />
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

      {/* 6 Real Statistics Cards */}
      <section className="lv-stats-grid" aria-label="Vault statistics">
        <StatCard
          label="Total Documents"
          value={stats.totalDocuments}
          icon={FileStack}
          accentBg="var(--purple-soft)"
          accentColor="var(--purple-primary)"
          hint="Stored in IndexedDB"
          onClick={() => onNavigate('documents')}
        />
        <StatCard
          label="Total Categories"
          value={stats.totalCategories}
          icon={FolderKanban}
          accentBg="var(--teal-soft)"
          accentColor="var(--teal-hover)"
          hint="Active categories"
          onClick={() => onNavigate('documents')}
        />
        <StatCard
          label="Expiring Soon"
          value={stats.expiringSoonCount}
          icon={Clock}
          accentBg="var(--warning-soft)"
          accentColor="#B45309"
          hint="Within 30 days"
          onClick={() => onNavigate('calendar')}
        />
        <StatCard
          label="Expired Documents"
          value={stats.expiredCount}
          icon={AlertOctagon}
          accentBg="var(--danger-soft)"
          accentColor="var(--danger)"
          hint="Needs renewal"
          onClick={() => onNavigate('calendar')}
        />
        <StatCard
          label="Storage Used"
          value={formatBytes(stats.totalBytes)}
          icon={HardDrive}
          accentBg="var(--info-soft)"
          accentColor="var(--info)"
          hint="Local browser bytes"
          onClick={() => onNavigate('settings')}
        />
        <StatCard
          label="Duplicate Documents"
          value={stats.duplicateFilesCount}
          icon={CopyCheck}
          accentBg="var(--purple-soft)"
          accentColor="var(--purple-primary)"
          hint={`${stats.duplicateGroupCount} SHA-256 group(s)`}
          onClick={() => onNavigate('duplicates')}
        />
      </section>

      {/* Primary Row: Recent Documents + Category Distribution */}
      <section className="lv-dashboard-grid">
        <RecentDocumentsCard
          documents={documents}
          onPreview={onPreviewDocument}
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
