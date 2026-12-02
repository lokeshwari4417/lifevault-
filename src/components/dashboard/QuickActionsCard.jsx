import React from 'react';
import { UploadCloud, ScanText, CopyCheck, CalendarClock } from 'lucide-react';

export default function QuickActionsCard({ onNavigate }) {
  const actions = [
    {
      id: 'upload',
      title: 'Upload Document',
      desc: 'Add PDF, JPG, or PNG files',
      icon: UploadCloud,
      color: 'var(--purple-primary)',
      bg: 'var(--purple-soft)',
    },
    {
      id: 'ocr',
      title: 'Scan Document',
      desc: 'Extract & edit OCR text',
      icon: ScanText,
      color: 'var(--teal-hover)',
      bg: 'var(--teal-soft)',
    },
    {
      id: 'duplicates',
      title: 'Find Duplicates',
      desc: 'SHA-256 exact match scan',
      icon: CopyCheck,
      color: '#B45309',
      bg: 'var(--warning-soft)',
    },
    {
      id: 'calendar',
      title: 'Expiry Calendar',
      desc: 'Track upcoming renewals',
      icon: CalendarClock,
      color: 'var(--success)',
      bg: 'var(--success-soft)',
    },
  ];

  return (
    <div className="lv-card">
      <div className="lv-card-header">
        <div className="lv-card-title-group">
          <h3 className="card-heading">Quick Actions</h3>
          <span className="supporting-text">Jump directly to common tasks</span>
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
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  background: item.bg,
                  color: item.color,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon size={19} />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14.5, color: 'var(--text-primary)' }}>
                  {item.title}
                </div>
                <div className="caption-text" style={{ marginTop: 2 }}>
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
