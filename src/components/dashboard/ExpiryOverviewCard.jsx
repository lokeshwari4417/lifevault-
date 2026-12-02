import React from 'react';
import { CalendarClock, ArrowRight } from 'lucide-react';
import Button from '../common/Button.jsx';

export default function ExpiryOverviewCard({ stats, onOpenCalendar }) {
  const rows = [
    {
      label: 'Expired Documents',
      count: stats.expiredCount,
      color: 'var(--danger)',
      bg: 'var(--danger-soft)',
    },
    {
      label: 'Expiring Within 7 Days',
      count: stats.expiring7Count,
      color: '#DC2626',
      bg: 'rgba(239, 68, 68, 0.1)',
    },
    {
      label: 'Expiring Within 30 Days',
      count: stats.expiring30Count,
      color: '#B45309',
      bg: 'var(--warning-soft)',
    },
    {
      label: 'Valid Documents',
      count: stats.validCount,
      color: 'var(--success)',
      bg: 'var(--success-soft)',
    },
  ];

  return (
    <div className="lv-card">
      <div className="lv-card-header">
        <div className="lv-card-title-group">
          <h3 className="card-heading">Expiry Overview</h3>
          <span className="supporting-text">Real-time status from confirmed expiry dates</span>
        </div>
        <CalendarClock size={20} style={{ color: 'var(--teal-accent)' }} />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {rows.map((row) => (
          <div
            key={row.label}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '12px 14px',
              borderRadius: 12,
              background: 'var(--bg-primary)',
              border: '1px solid var(--border-color)',
            }}
          >
            <span style={{ fontWeight: 600, fontSize: 14 }}>{row.label}</span>
            <span
              style={{
                padding: '3px 12px',
                borderRadius: 999,
                fontWeight: 800,
                fontSize: 13.5,
                background: row.bg,
                color: row.color,
              }}
            >
              {row.count}
            </span>
          </div>
        ))}
      </div>

      <Button
        variant="secondary"
        size="sm"
        onClick={onOpenCalendar}
        style={{ width: '100%', marginTop: 14 }}
      >
        Open Expiry Calendar
        <ArrowRight size={15} />
      </Button>
    </div>
  );
}
