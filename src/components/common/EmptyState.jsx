import React from 'react';

export default function EmptyState({
  icon: Icon,
  title,
  description,
  action = null,
}) {
  return (
    <div className="lv-empty-state">
      {Icon && (
        <div className="lv-empty-icon">
          <Icon size={28} />
        </div>
      )}
      <h3 className="card-heading" style={{ marginBottom: 6 }}>
        {title}
      </h3>
      <p className="supporting-text" style={{ maxWidth: 440, marginBottom: action ? 20 : 0 }}>
        {description}
      </p>
      {action}
    </div>
  );
}
