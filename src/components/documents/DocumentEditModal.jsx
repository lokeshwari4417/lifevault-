import React, { useEffect, useState } from 'react';
import { Calendar, Save } from 'lucide-react';
import Modal from '../common/Modal.jsx';
import Button from '../common/Button.jsx';
import { CATEGORIES } from '../../utils/constants.js';
import { isValidIsoDateString } from '../../utils/validation.js';
import { formatDate } from '../../utils/formatters.js';

export default function DocumentEditModal({
  doc,
  isOpen,
  onClose,
  onSave,
}) {
  const [displayName, setDisplayName] = useState('');
  const [category, setCategory] = useState('Other Documents');
  const [keywordsText, setKeywordsText] = useState('');
  const [confirmedExpiryDate, setConfirmedExpiryDate] = useState('');
  const [notes, setNotes] = useState('');
  const [ocrText, setOcrText] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!doc || !isOpen) return;
    setDisplayName(doc.displayName || doc.originalFileName || '');
    setCategory(doc.category || 'Other Documents');
    setKeywordsText((doc.keywords || []).join(', '));
    setConfirmedExpiryDate(doc.confirmedExpiryDate || '');
    setNotes(doc.notes || '');
    setOcrText(doc.ocrText || '');
    setError('');
  }, [doc, isOpen]);

  if (!doc || !isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!displayName.trim()) {
      setError('Document name cannot be empty.');
      return;
    }

    if (confirmedExpiryDate && !isValidIsoDateString(confirmedExpiryDate)) {
      setError('Please enter a valid expiry date or leave it blank.');
      return;
    }

    setSaving(true);
    try {
      await onSave(doc.id, {
        displayName: displayName.trim(),
        category,
        keywords: keywordsText,
        confirmedExpiryDate,
        notes,
        ocrText,
        userConfirmed: true,
      });
      onClose();
    } catch (err) {
      setError(err?.message || 'Failed to save document updates.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Edit Document Details"
      subtitle="Changes are saved locally to IndexedDB and marked as user-confirmed."
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="lv-doc-edit-form" variant="primary" disabled={saving}>
            <Save size={16} />
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </>
      }
    >
      <form
        id="lv-doc-edit-form"
        onSubmit={handleSubmit}
        style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
      >
        {error && <div className="lv-alert lv-alert-danger">{error}</div>}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14 }}>
          <div className="lv-field">
            <label className="lv-label" htmlFor="edit-doc-name">
              Document Title
            </label>
            <input
              id="edit-doc-name"
              className="lv-input"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={200}
              required
            />
          </div>

          <div className="lv-field">
            <label className="lv-label" htmlFor="edit-doc-category">
              Category
            </label>
            <select
              id="edit-doc-category"
              className="lv-select"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14 }}>
          <div className="lv-field">
            <label className="lv-label" htmlFor="edit-doc-expiry">
              Confirmed Expiry / Renewal Date
            </label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                id="edit-doc-expiry"
                type="date"
                className="lv-input"
                value={confirmedExpiryDate}
                onChange={(e) => setConfirmedExpiryDate(e.target.value)}
              />
              {confirmedExpiryDate && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setConfirmedExpiryDate('')}
                >
                  Clear
                </Button>
              )}
            </div>
          </div>

          <div className="lv-field">
            <label className="lv-label" htmlFor="edit-doc-keywords">
              Keywords (comma-separated)
            </label>
            <input
              id="edit-doc-keywords"
              className="lv-input"
              placeholder="e.g. passport, travel, renewal"
              value={keywordsText}
              onChange={(e) => setKeywordsText(e.target.value)}
            />
          </div>
        </div>

        {Array.isArray(doc.detectedDates) && doc.detectedDates.length > 0 && (
          <div style={{ padding: 12, borderRadius: 12, background: 'var(--bg-primary)', border: '1px solid var(--border-color)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700, marginBottom: 8 }}>
              <Calendar size={14} style={{ color: 'var(--purple-primary)' }} />
              Dates Detected in Document (Click to apply as expiry if appropriate)
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {doc.detectedDates.map((d, idx) => (
                <Button
                  key={`${d.isoDate}_${idx}`}
                  size="sm"
                  variant={confirmedExpiryDate === d.isoDate ? 'primary' : 'secondary'}
                  onClick={() => setConfirmedExpiryDate(d.isoDate)}
                >
                  {formatDate(d.isoDate)} ({d.label})
                </Button>
              ))}
            </div>
          </div>
        )}

        <div className="lv-field">
          <label className="lv-label" htmlFor="edit-doc-notes">
            Personal Notes
          </label>
          <input
            id="edit-doc-notes"
            className="lv-input"
            placeholder="Optional personal reminder or reference note..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={500}
          />
        </div>

        <div className="lv-field">
          <label className="lv-label" htmlFor="edit-doc-ocr">
            Extracted OCR Text
          </label>
          <textarea
            id="edit-doc-ocr"
            className="lv-textarea"
            value={ocrText}
            onChange={(e) => setOcrText(e.target.value)}
            style={{ minHeight: 140, fontFamily: 'var(--font-mono)', fontSize: 13 }}
          />
        </div>
      </form>
    </Modal>
  );
}
