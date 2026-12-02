import React from 'react';

/**
 * Safely renders text with highlighted search matches without dangerouslySetInnerHTML.
 */
export default function SearchHighlight({ text = '', query = '' }) {
  const str = String(text || '');
  const q = (query || '').trim();
  if (!q) return <>{str}</>;

  const lowerStr = str.toLowerCase();
  const lowerQ = q.toLowerCase();
  const parts = [];
  let cursor = 0;

  while (cursor < str.length) {
    const idx = lowerStr.indexOf(lowerQ, cursor);
    if (idx === -1) {
      parts.push({ text: str.slice(cursor), match: false });
      break;
    }
    if (idx > cursor) {
      parts.push({ text: str.slice(cursor, idx), match: false });
    }
    parts.push({ text: str.slice(idx, idx + q.length), match: true });
    cursor = idx + q.length;
  }

  return (
    <>
      {parts.map((part, idx) =>
        part.match ? (
          <mark key={idx} className="lv-highlight">
            {part.text}
          </mark>
        ) : (
          <React.Fragment key={idx}>{part.text}</React.Fragment>
        )
      )}
    </>
  );
}
