import React from 'react';
import { AlertCircle, CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';

const ICON_MAP = {
  success: CheckCircle2,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
};

const COLOR_MAP = {
  success: 'var(--success)',
  error: 'var(--danger)',
  warning: 'var(--warning)',
  info: 'var(--purple-primary)',
};

export default function ToastContainer({ toasts, onDismiss }) {
  if (!toasts || toasts.length === 0) return null;

  return (
    <div className="lv-toast-container" aria-live="polite">
      {toasts.map((toast) => {
        const Icon = ICON_MAP[toast.type] || Info;
        const color = COLOR_MAP[toast.type] || 'var(--purple-primary)';
        return (
          <div key={toast.id} className={`lv-toast lv-toast-${toast.type}`}>
            <Icon size={20} style={{ color, flexShrink: 0, marginTop: 2 }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              {toast.title && (
                <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 2 }}>
                  {toast.title}
                </div>
              )}
              <div style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                {toast.message}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              style={{
                border: 'none',
                background: 'transparent',
                color: 'var(--text-muted)',
                padding: 2,
              }}
            >
              <X size={16} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
