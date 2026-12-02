import React from 'react';

export default function StatCard({
  label,
  value,
  icon: Icon,
  accentBg = 'var(--purple-soft)',
  accentColor = 'var(--purple-primary)',
  hint = '',
  onClick = null,
}) {
  return (
    <div
      className={`lv-card lv-stat-card ${onClick ? 'lv-card-interactive' : ''}`}
      onClick={onClick || undefined}
      style={{ cursor: onClick ? 'pointer' : 'default' }}
    >
      <div className="lv-stat-top">
        <span className="lv-stat-label">{label}</span>
        {Icon && (
          <div
            className="lv-stat-icon"
            style={{ background: accentBg, color: accentColor }}
          >
            <Icon size={20} />
          </div>
        )}
      </div>
      <div>
        <div className="lv-stat-value">{value}</div>
        {hint && (
          <div className="caption-text" style={{ marginTop: 4 }}>
            {hint}
          </div>
        )}
      </div>
    </div>
  );
}
