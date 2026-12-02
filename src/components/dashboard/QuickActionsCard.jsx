import React from 'react';
import {
  UploadCloud,
  ScanText,
  Search,
  CopyCheck,
  CalendarClock,
} from 'lucide-react';

export default function QuickActionsCard({ onNavigate }) {
  const actions = [
    {
      id: 'upload',
      title: 'Upload Documents',
      desc: 'Add PDF, JPG, or PNG files',
      icon: UploadCloud,
      color: 'var(--purple-deep)',
      bg: 'var(--purple-soft)',
    },
    {
      id: 'ocr',
      title: 'Scan with OCR',
      desc: 'Extract & edit document text',
      icon: ScanText,
      color: 'var(--sage-deep)',
      bg: 'var(--sage-soft)',
    },
    {
      id: 'search',
      title: 'Search Documents',
      desc: 'Search OCR text & metadata',
      icon: Search,
      color: 'var(--peach-deep)',
      bg: 'var(--peach-soft)',
    },
    {
      id: 'duplicates',
      title: 'Find Duplicates',
      desc: 'SHA-256 exact hash match',
      icon: CopyCheck,
      color: 'var(--rose-deep)',
      bg: 'var(--rose-soft)',
    },
    {
      id: 'calendar',
      title: 'View Expiry Calendar',
      desc: 'Track upcoming renewals',
      icon: CalendarClock,
      color: 'var(--purple-deep)',
      bg: 'var(--purple-soft)',
    },
  ];

  return (
    <div className="lv-card">
      <div className="lv-card-header">
        <div className="lv-card-title-group">
          <h3 className="card-heading">Quick Actions</h3>
          <span className="supporting-text">Jump straight into any workflow</span>
        </div>
      </div>

      <div className="lv-quick-actions-grid">
        {actions.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className="lv-quick-action-tile"
              onClick={() => onNavigate(item.id)}
            >
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  background: item.bg,
                  color: item.color,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon size={20} />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-primary)' }}>
                  {item.title}
                </div>
                <div className="caption-text" style={{ marginTop: 3 }}>
                  {item.desc}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
