import React from 'react';
import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ label = 'Loading local vault...' }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        padding: '48px 20px',
        color: 'var(--text-secondary)',
      }}
    >
      <Loader2 size={32} className="spin" style={{ color: 'var(--purple-primary)' }} />
      <span style={{ fontSize: 14.5, fontWeight: 500 }}>{label}</span>
    </div>
  );
}
