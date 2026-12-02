import React from 'react';
import { CalendarClock, ArrowRight, CheckCircle2, Clock, AlertOctagon } from 'lucide-react';
import Button from '../common/Button.jsx';

export default function ExpiryOverviewCard({ stats, onOpenCalendar }) {
  const rows = [
    {
      label: 'Valid Documents',
      count: stats.validCount,
      icon: CheckCircle2,
      color: 'var(--success)',
      bg: 'var(--success-soft)',
      tileBg: '#F4FAF7',
    },
    {
      label: 'Upcoming (Within 30 Days)',
      count: stats.expiringSoonCount,
      icon: Clock,
      color: 'var(--peach-deep)',
      bg: 'var(--peach-soft)',
      tileBg: '#FFF8F1',
    },
    {
      label: 'Expired Documents',
      count: stats.expiredCount,
      icon: AlertOctagon,
      color: 'var(--rose-deep)',
      bg: 'var(--rose-soft)',
      tileBg: '#FEF4F6',
    },
  ];

  return (
    <div className="lv-card">
      <div className="lv-card-header">
        <div className="lv-card-title-group">
          <h3 className="card-heading">Expiry Overview</h3>
          <span className="supporting-text">Live counts from confirmed dates</span>
        </div>
        <CalendarClock size={20} style={{ color: 'var(--purple-deep)' }} />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
        {rows.map((row) => {
          const Icon = row.icon;
          return (
            <div
              key={row.label}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '13px 15px',
                borderRadius: 14,
                background: row.tileBg,
                border: '1px solid var(--border-color)',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10, fontWeight: 600, fontSize: 14.5 }}>
                <Icon size={18} style={{ color: row.color }} />
                {row.label}
              </span>
              <span
                style={{
                  padding: '4px 13px',
                  borderRadius: 999,
                  fontWeight: 800,
                  fontSize: 14.5,
                  background: row.bg,
                  color: row.color,
                }}
              >
                {row.count}
              </span>
            </div>
          );
        })}
      </div>

      <Button
        variant="secondary"
        size="sm"
        onClick={onOpenCalendar}
        style={{ width: '100%', marginTop: 16 }}
      >
        Open Expiry Calendar
        <ArrowRight size={15} />
      </Button>
    </div>
  );
}
