import React from 'react';
import AnimatedNumber from './AnimatedNumber.jsx';

export default function StatCard({
  label,
  value,
  icon: Icon,
  accentBg = 'var(--purple-soft)',
  accentColor = 'var(--purple-deep)',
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
            <Icon size={21} />
          </div>
        )}
      </div>
      <div>
        <div className="lv-stat-value">
          {typeof value === 'number' ? <AnimatedNumber value={value} /> : value}
        </div>
        {hint && (
          <div className="caption-text" style={{ marginTop: 6 }}>
            {hint}
          </div>
        )}
      </div>
    </div>
  );
}
