import React from 'react';
import { UploadCloud, Edit3, Trash2, Download, Activity } from 'lucide-react';
import { formatDateTime } from '../../utils/formatters.js';

const TYPE_META = {
  upload: { icon: UploadCloud, color: 'var(--purple-primary)', bg: 'var(--purple-soft)' },
  edit: { icon: Edit3, color: 'var(--teal-hover)', bg: 'var(--teal-soft)' },
  delete: { icon: Trash2, color: 'var(--danger)', bg: 'var(--danger-soft)' },
  export: { icon: Download, color: 'var(--success)', bg: 'var(--success-soft)' },
};

export default function ActivityFeedCard({ activities }) {
  const items = activities.slice(0, 6);

  return (
    <div className="lv-card">
      <div className="lv-card-header">
        <div className="lv-card-title-group">
          <h3 className="card-heading">Activity Overview</h3>
          <span className="supporting-text">Recent local vault actions</span>
        </div>
        <Activity size={20} style={{ color: 'var(--purple-primary)' }} />
      </div>

      {items.length === 0 ? (
        <div style={{ padding: '28px 12px', textAlign: 'center' }} className="supporting-text">
          No recorded activity yet. Actions like uploads, edits, deletions, and exports appear here.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {items.map((act) => {
            const meta = TYPE_META[act.type] || TYPE_META.edit;
            const Icon = meta.icon;
            return (
              <div
                key={act.id}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 10,
                  padding: '10px 12px',
                  borderRadius: 12,
                  background: 'var(--bg-primary)',
                  border: '1px solid var(--border-color)',
                }}
              >
                <div
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 8,
                    background: meta.bg,
                    color: meta.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Icon size={15} />
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>
                    {act.message}
                  </div>
                  <div className="caption-text" style={{ marginTop: 2 }}>
                    {formatDateTime(act.timestamp)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
