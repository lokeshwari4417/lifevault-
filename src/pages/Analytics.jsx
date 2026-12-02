import React, { useMemo } from 'react';
import { Download, FileSpreadsheet, FileText, ShieldCheck } from 'lucide-react';
import Button from '../components/common/Button.jsx';
import StatCard from '../components/common/StatCard.jsx';
import ChartCanvas from '../components/analytics/ChartCanvas.jsx';
import { CATEGORIES, CATEGORY_COLORS } from '../utils/constants.js';
import { formatBytes, getShortFileType } from '../utils/formatters.js';
import {
  exportCategorySummaryCsv,
  exportExpiryReportCsv,
  exportExpiryReportPdf,
  exportInventoryCsv,
  exportInventoryPdf,
} from '../services/exportService.js';

export default function Analytics({
  documents,
  stats,
  onRecordActivity,
  notify,
}) {
  const categoryChart = useMemo(() => {
    const items = CATEGORIES.map((cat) => ({
      cat,
      count: documents.filter((d) => d.category === cat).length,
    })).filter((i) => i.count > 0);

    return {
      hasData: items.length > 0,
      data: {
        labels: items.map((i) => i.cat),
        datasets: [
          {
            data: items.map((i) => i.count),
            backgroundColor: items.map((i) => CATEGORY_COLORS[i.cat] || '#9675D4'),
            borderWidth: 2,
            borderColor: '#FFFFFF',
          },
        ],
      },
      options: {
        cutout: '58%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: { boxWidth: 12, padding: 14, color: '#292638', font: { size: 12.5, weight: '600' } },
          },
        },
      },
    };
  }, [documents]);

  const fileTypeChart = useMemo(() => {
    const counts = { PDF: 0, JPG: 0, PNG: 0 };
    for (const d of documents) {
      const t = getShortFileType(d.mimeType, d.originalFileName);
      counts[t] = (counts[t] || 0) + 1;
    }
    const entries = Object.entries(counts).filter(([, c]) => c > 0);
    return {
      hasData: entries.length > 0,
      data: {
        labels: entries.map(([k]) => k),
        datasets: [
          {
            data: entries.map(([, v]) => v),
            backgroundColor: ['#9675D4', '#E9A0AD', '#91B9A8'],
            borderWidth: 2,
            borderColor: '#FFFFFF',
          },
        ],
      },
      options: {
        plugins: {
          legend: {
            position: 'bottom',
            labels: { boxWidth: 12, padding: 14, color: '#292638', font: { size: 12.5, weight: '600' } },
          },
        },
      },
    };
  }, [documents]);

  const currentYear = new Date().getFullYear();
  const currentMonthIdx = new Date().getMonth();

  const monthlyChart = useMemo(() => {
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(currentYear, currentMonthIdx - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      months.push({ key, label, count: 0 });
    }
    for (const doc of documents) {
      if (!doc.uploadTimestamp) continue;
      const key = doc.uploadTimestamp.slice(0, 7);
      const bucket = months.find((m) => m.key === key);
      if (bucket) bucket.count += 1;
    }
    return {
      data: {
        labels: months.map((m) => m.label),
        datasets: [
          {
            label: 'Documents Uploaded',
            data: months.map((m) => m.count),
            backgroundColor: '#9675D4',
            hoverBackgroundColor: '#7653B6',
            borderRadius: 10,
            maxBarThickness: 42,
          },
        ],
      },
      options: {
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true, ticks: { stepSize: 1, precision: 0, color: '#777383' }, grid: { color: '#F3ECE8' } },
          x: { grid: { display: false }, ticks: { color: '#292638' } },
        },
      },
    };
  }, [documents, currentYear, currentMonthIdx]);

  const expiryChart = useMemo(() => {
    return {
      data: {
        labels: ['Expired', 'Within 7d', 'Within 30d', 'Valid', 'No Expiry'],
        datasets: [
          {
            label: 'Documents',
            data: [
              stats.expiredCount,
              stats.expiring7Count,
              stats.expiring30Count,
              stats.validCount,
              stats.noExpiryCount,
            ],
            backgroundColor: ['#D96A72', '#E9A0AD', '#F2BE91', '#91B9A8', '#D7D0CC'],
            borderRadius: 10,
            maxBarThickness: 38,
          },
        ],
      },
      options: {
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true, ticks: { stepSize: 1, precision: 0, color: '#777383' }, grid: { color: '#F3ECE8' } },
          x: { grid: { display: false }, ticks: { color: '#292638' } },
        },
      },
    };
  }, [stats]);

  const runExport = async (fn, label) => {
    if (documents.length === 0) {
      notify?.('Upload at least one document before exporting reports.', 'warning');
      return;
    }
    try {
      await fn(documents);
      await onRecordActivity?.('export', `Exported ${label}`);
      notify?.(`${label} downloaded successfully.`, 'success');
    } catch (err) {
      notify?.(err?.message || `Failed to export ${label}.`, 'error');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div className="lv-page-header">
        <div>
          <h2 className="page-heading">Analytics & Reports</h2>
          <p className="lv-page-subtitle">
            Live vault insights calculated from IndexedDB records with privacy-safe PDF and CSV exports.
          </p>
        </div>
      </div>

      {/* KPI Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))', gap: 16 }}>
        <StatCard label="Total Documents" value={stats.totalDocuments} />
        <StatCard label="Storage Used" value={formatBytes(stats.totalBytes)} />
        <StatCard label="Expiring / Expired" value={stats.expiredCount + stats.expiringSoonCount} />
        <StatCard label="Exact Duplicates" value={stats.duplicateFilesCount} />
      </div>

      {/* Export Reports Panel */}
      <div className="lv-card">
        <div className="lv-card-header" style={{ flexWrap: 'wrap' }}>
          <div className="lv-card-title-group">
            <h3 className="card-heading">Export Vault Reports</h3>
            <span className="supporting-text">
              Includes document names, categories, upload dates, and expiry statuses. Sensitive OCR text is excluded by default.
            </span>
          </div>
          <span className="lv-badge lv-badge-sage">
            <ShieldCheck size={14} />
            Privacy-Safe Exports
          </span>
        </div>

        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <Button variant="primary" onClick={() => runExport(exportInventoryPdf, 'PDF Document Inventory')}>
            <FileText size={16} />
            PDF Document Inventory
          </Button>
          <Button variant="secondary" onClick={() => runExport(exportInventoryCsv, 'CSV Document Inventory')}>
            <FileSpreadsheet size={16} />
            CSV Document Inventory
          </Button>
          <Button variant="secondary" onClick={() => runExport(exportCategorySummaryCsv, 'CSV Category Summary')}>
            <Download size={16} />
            CSV Category Summary
          </Button>
          <Button variant="secondary" onClick={() => runExport(exportExpiryReportPdf, 'PDF Expiry Report')}>
            <FileText size={16} />
            PDF Expiry Report
          </Button>
          <Button variant="secondary" onClick={() => runExport(exportExpiryReportCsv, 'CSV Expiry Report')}>
            <FileSpreadsheet size={16} />
            CSV Expiry Report
          </Button>
        </div>
      </div>

      {/* Charts */}
      <div className="lv-analytics-grid">
        <div className="lv-card">
          <h3 className="card-heading" style={{ marginBottom: 16 }}>Documents by Category</h3>
          {categoryChart.hasData ? (
            <ChartCanvas type="doughnut" data={categoryChart.data} options={categoryChart.options} />
          ) : (
            <div className="supporting-text" style={{ padding: '48px 0', textAlign: 'center' }}>
              No documents available yet.
            </div>
          )}
        </div>

        <div className="lv-card">
          <h3 className="card-heading" style={{ marginBottom: 16 }}>File Types Distribution</h3>
          {fileTypeChart.hasData ? (
            <ChartCanvas type="pie" data={fileTypeChart.data} options={fileTypeChart.options} />
          ) : (
            <div className="supporting-text" style={{ padding: '48px 0', textAlign: 'center' }}>
              No documents available yet.
            </div>
          )}
        </div>

        <div className="lv-card">
          <h3 className="card-heading" style={{ marginBottom: 16 }}>Monthly Upload Activity</h3>
          <ChartCanvas type="bar" data={monthlyChart.data} options={monthlyChart.options} />
        </div>

        <div className="lv-card">
          <h3 className="card-heading" style={{ marginBottom: 16 }}>Expiry Status Breakdown</h3>
          <ChartCanvas type="bar" data={expiryChart.data} options={expiryChart.options} />
        </div>
      </div>
    </div>
  );
}
