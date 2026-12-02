import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export default function Modal({
  isOpen,
  onClose,
  title,
  subtitle = '',
  size = 'md',
  footer = null,
  children,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const sizeClass = size === 'lg' ? 'lv-modal-lg' : size === 'xl' ? 'lv-modal-xl' : '';

  return (
    <div
      className="lv-modal-backdrop"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className={`lv-modal ${sizeClass}`.trim()}>
        <div className="lv-modal-header">
          <div>
            <h3 className="card-heading">{title}</h3>
            {subtitle && <p className="supporting-text" style={{ marginTop: 3 }}>{subtitle}</p>}
          </div>
          <button
            type="button"
            className="lv-icon-btn"
            aria-label="Close modal"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>
        <div className="lv-modal-body">{children}</div>
        {footer && <div className="lv-modal-footer">{footer}</div>}
      </div>
    </div>
  );
}
