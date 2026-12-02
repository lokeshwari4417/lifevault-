import React from 'react';

export default function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  type = 'button',
  ...props
}) {
  const variantClass = `lv-btn-${variant}`;
  const sizeClass = size === 'sm' ? 'lv-btn-sm' : size === 'lg' ? 'lv-btn-lg' : '';
  return (
    <button
      type={type}
      className={`lv-btn ${variantClass} ${sizeClass} ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  );
}
