import React from 'react';

export default function Badge({ variant = 'neutral', className = '', children }) {
  return (
    <span className={`lv-badge lv-badge-${variant} ${className}`.trim()}>
      {children}
    </span>
  );
}
