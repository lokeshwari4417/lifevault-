import React from 'react';

export default function SkeletonLoader({ rows = 3 }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }} aria-busy="true" aria-label="Loading vault content">
      <div className="lv-skeleton" style={{ height: 150, borderRadius: 26 }} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 }}>
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="lv-skeleton" style={{ height: 112, borderRadius: 20 }} />
        ))}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="lv-skeleton" style={{ height: 68, borderRadius: 16 }} />
        ))}
      </div>
    </div>
  );
}
