import React from 'react';

export default function Tooltip({ text, children }) {
  return (
    <span className="lv-tooltip-wrap">
      {children}
      <span className="lv-tooltip-box" role="tooltip">
        {text}
      </span>
    </span>
  );
}
