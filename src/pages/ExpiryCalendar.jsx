import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CalendarClock,
  Info,
  Plus,
  Eye,
  Edit3,
} from 'lucide-react';
import Button from '../components/common/Button.jsx';
import Badge from '../components/common/Badge.jsx';
import Modal from '../components/common/Modal.jsx';
import { getExpiryStatus } from '../services/dateExtractionService.js';
import { formatDate } from '../utils/formatters.js';
import { isValidIsoDateString } from '../utils/validation.js';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function ExpiryCalendar({
  documents,
  stats,
  onUpdateDocument,
  onPreviewDocument,
  onEditDocument,
  notify,
}) {
  const today = new Date();
  const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(
    today.getDate()
  ).padStart(2, '0')}`;

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDayIso, setSelectedDayIso] = useState(todayIso);
  const [reminderModalOpen, setReminderModalOpen] = useState(false);
  const [reminderDocId, setReminderDocId] = useState('');
  const [reminderDate, setReminderDate] = useState('');

  const eventsByDate = useMemo(() => {
    const map = new Map();
    for (const doc of documents) {
      if (!doc.confirmedExpiryDate) continue;
      if (!map.has(doc.confirmedExpiryDate)) {
        map.set(doc.confirmedExpiryDate, []);
      }
      map.get(doc.confirmedExpiryDate).push(doc);
    }
    return map;
  }, [documents]);

  const calendarCells = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1);
    const startWeekday = firstDayOfMonth.getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();

    const cells = [];

    for (let i = startWeekday - 1; i >= 0; i--) {
      const dayNum = prevMonthDays - i;
      const d = new Date(viewYear, viewMonth - 1, dayNum);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
      cells.push({ dayNum, iso, outside: true });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ dayNum: d, iso, outside: false });
    }

    const remaining = 42 - cells.length;
    for (let d = 1; d <= remaining; d++) {
      const dt = new Date(viewYear, viewMonth + 1, d);
      const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ dayNum: d, iso, outside: true });
    }

    return cells;
  }, [viewYear, viewMonth]);

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const trackedList = useMemo(() => {
    return documents
      .filter((d) => Boolean(d.confirmedExpiryDate))
      .map((doc) => ({ doc, status: getExpiryStatus(doc.confirmedExpiryDate) }))
      .sort((a, b) => (a.status.daysRemaining ?? 9999) - (b.status.daysRemaining ?? 9999));
  }, [documents]);

  const selectedDayDocs = selectedDayIso ? eventsByDate.get(selectedDayIso) || [] : [];

  const handleSaveReminder = async (e) => {
    e.preventDefault();
    if (!reminderDocId) {
      notify?.('Please choose a document.', 'error');
      return;
    }
    if (reminderDate && !isValidIsoDateString(reminderDate)) {
      notify?.('Please enter a valid date.', 'error');
      return;
    }
    try {
      await onUpdateDocument(reminderDocId, {
        confirmedExpiryDate: reminderDate,
        userConfirmed: true,
      });
      notify?.(
        reminderDate ? 'Expiry reminder date saved.' : 'Expiry reminder removed.',
        'success'
      );
      setReminderModalOpen(false);
    } catch (err) {
      notify?.(err?.message || 'Failed to update reminder date.', 'error');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div className="lv-page-header">
        <div>
          <h2 className="page-heading">Expiry Calendar & Reminders</h2>
          <p className="lv-page-subtitle">
            Track expired, upcoming, and valid documents with pastel status indicators and live date calculations.
          </p>
        </div>

        <Button
          variant="primary"
          onClick={() => {
            setReminderDocId(documents[0]?.id || '');
            setReminderDate(selectedDayIso || todayIso);
            setReminderModalOpen(true);
          }}
          disabled={documents.length === 0}
        >
          <Plus size={16} />
          Add / Edit Reminder Date
        </Button>
      </div>

      {/* Honest In-App Reminder Statement */}
      <div className="lv-alert lv-alert-info">
        <Info size={18} style={{ flexShrink: 0, marginTop: 2, color: 'var(--purple-deep)' }} />
        <span style={{ fontSize: 14 }}>
          <strong>In-App Local Reminders:</strong> LifeVault calculates expiry alerts locally in your
          browser whenever you open the app (no backend email, SMS, or external push notifications).
        </span>
      </div>

      {/* Status Summary Pills */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <Badge variant="rose">Expired: {stats.expiredCount}</Badge>
        <Badge variant="rose">Within 7 Days: {stats.expiring7Count}</Badge>
        <Badge variant="peach">Within 30 Days: {stats.expiring30Count}</Badge>
        <Badge variant="lavender">Within 90 Days: {stats.expiring90Count}</Badge>
        <Badge variant="sage">Valid (&gt;90d): {Math.max(0, stats.validCount - stats.expiring90Count)}</Badge>
        <Badge variant="neutral">No Expiry Date: {stats.noExpiryCount}</Badge>
      </div>

      {/* Calendar + Interactive Event Details Side Panel */}
      <div className="lv-dashboard-grid" style={{ alignItems: 'start' }}>
        <div className="lv-card">
          <div className="lv-card-header" style={{ flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <CalendarClock size={21} style={{ color: 'var(--purple-deep)' }} />
              <h3 className="section-heading">{monthLabel}</h3>
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <Button size="sm" variant="secondary" onClick={handlePrevMonth} aria-label="Previous month">
                <ChevronLeft size={16} />
                Prev
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setViewYear(today.getFullYear());
                  setViewMonth(today.getMonth());
                  setSelectedDayIso(todayIso);
                }}
              >
                Today
              </Button>
              <Button size="sm" variant="secondary" onClick={handleNextMonth} aria-label="Next month">
                Next
                <ChevronRight size={16} />
              </Button>
            </div>
          </div>

          <div className="lv-calendar-grid">
            {WEEKDAYS.map((wd) => (
              <div key={wd} className="lv-calendar-weekday">
                {wd}
              </div>
            ))}

            {calendarCells.map((cell) => {
              const events = eventsByDate.get(cell.iso) || [];
              const isToday = cell.iso === todayIso;
              const isSelected = cell.iso === selectedDayIso;

              return (
                <button
                  key={cell.iso}
                  type="button"
                  className={`lv-calendar-day ${cell.outside ? 'is-outside' : ''} ${
                    isToday ? 'is-today' : ''
                  }`}
                  style={
                    isSelected && !isToday
                      ? { borderColor: 'var(--purple-secondary)', background: '#FBF7FF' }
                      : undefined
                  }
                  onClick={() => setSelectedDayIso(cell.iso)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                    <span
                      style={{
                        fontWeight: isToday || isSelected ? 800 : 600,
                        fontSize: 13.5,
                        color: isToday ? 'var(--purple-deep)' : 'var(--text-primary)',
                      }}
                    >
                      {cell.dayNum}
                    </span>
                    {events.length > 0 && (
                      <span className="caption-text" style={{ fontWeight: 700 }}>
                        {events.length}
                      </span>
                    )}
                  </div>

                  {events.slice(0, 2).map((doc) => {
                    const status = getExpiryStatus(doc.confirmedExpiryDate);
                    const bg =
                      status.code === 'expired' || status.code === 'expiring_7'
                        ? 'var(--rose-soft)'
                        : status.code === 'expiring_30'
                        ? 'var(--peach-soft)'
                        : 'var(--sage-soft)';
                    const color =
                      status.code === 'expired' || status.code === 'expiring_7'
                        ? 'var(--rose-deep)'
                        : status.code === 'expiring_30'
                        ? 'var(--peach-deep)'
                        : 'var(--sage-deep)';
                    return (
                      <div
                        key={doc.id}
                        className="lv-calendar-event"
                        style={{ background: bg, color }}
                      >
                        {doc.displayName}
                      </div>
                    );
                  })}
                  {events.length > 2 && (
                    <div className="caption-text">+{events.length - 2} more</div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive Day Event Details Panel */}
        <div className="lv-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="lv-card-title-group">
            <h3 className="card-heading">Event Details</h3>
            <span className="supporting-text">{formatDate(selectedDayIso)}</span>
          </div>

          {selectedDayDocs.length === 0 ? (
            <div
              style={{
                padding: '28px 16px',
                borderRadius: 16,
                background: 'var(--bg-primary)',
                border: '1px dashed var(--border-strong)',
                textAlign: 'center',
              }}
            >
              <p className="supporting-text" style={{ marginBottom: 12 }}>
                No documents expire on {formatDate(selectedDayIso)}.
              </p>
              {documents.length > 0 && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setReminderDocId(documents[0]?.id || '');
                    setReminderDate(selectedDayIso);
                    setReminderModalOpen(true);
                  }}
                >
                  <Plus size={14} />
                  Assign Document to Date
                </Button>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {selectedDayDocs.map((doc) => {
                const st = getExpiryStatus(doc.confirmedExpiryDate);
                return (
                  <div
                    key={doc.id}
                    style={{
                      padding: 14,
                      borderRadius: 14,
                      border: '1px solid var(--border-color)',
                      background: 'var(--bg-primary)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 10,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 15.5 }}>{doc.displayName}</div>
                      <div className="caption-text">{doc.category}</div>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span className={`lv-badge ${st.badgeClass}`}>{st.label}</span>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <Button size="sm" variant="secondary" onClick={() => onEditDocument(doc)}>
                          <Edit3 size={14} />
                          Edit
                        </Button>
                        <Button size="sm" variant="primary" onClick={() => onPreviewDocument(doc)}>
                          <Eye size={14} />
                          Open
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Upcoming & Expired Timeline List */}
      <div className="lv-card">
        <div className="lv-card-header">
          <div className="lv-card-title-group">
            <h3 className="card-heading">Upcoming & Expired Timeline</h3>
            <span className="supporting-text">Ordered by nearest / most overdue date</span>
          </div>
        </div>

        {trackedList.length === 0 ? (
          <div className="supporting-text" style={{ padding: '24px 0', textAlign: 'center' }}>
            No documents currently have a confirmed expiry date. Click &quot;Add / Edit Reminder Date&quot; above to track one.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {trackedList.map(({ doc, status }) => (
              <div
                key={doc.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  padding: '14px 16px',
                  borderRadius: 14,
                  background: 'var(--bg-primary)',
                  border: '1px solid var(--border-color)',
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15.5 }}>{doc.displayName}</div>
                  <div className="caption-text">
                    {doc.category} • Expiry Date: {formatDate(doc.confirmedExpiryDate)}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className={`lv-badge ${status.badgeClass}`}>{status.label}</span>
                  <Button size="sm" variant="secondary" onClick={() => onEditDocument(doc)}>
                    <Edit3 size={14} />
                    Edit Date
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => onPreviewDocument(doc)}>
                    <Eye size={14} />
                    View
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add/Edit Reminder Modal */}
      <Modal
        isOpen={reminderModalOpen}
        onClose={() => setReminderModalOpen(false)}
        title="Add or Edit Expiry Reminder Date"
        footer={
          <>
            <Button variant="secondary" onClick={() => setReminderModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="lv-reminder-form" variant="primary">
              Save Reminder
            </Button>
          </>
        }
      >
        <form
          id="lv-reminder-form"
          onSubmit={handleSaveReminder}
          style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
        >
          <div className="lv-field">
            <label className="lv-label" htmlFor="rem-doc-select">
              Document
            </label>
            <select
              id="rem-doc-select"
              className="lv-select"
              value={reminderDocId}
              onChange={(e) => {
                const id = e.target.value;
                setReminderDocId(id);
                const found = documents.find((d) => d.id === id);
                setReminderDate(found?.confirmedExpiryDate || '');
              }}
            >
              {documents.map((doc) => (
                <option key={doc.id} value={doc.id}>
                  {doc.displayName}
                </option>
              ))}
            </select>
          </div>

          <div className="lv-field">
            <label className="lv-label" htmlFor="rem-date-input">
              Expiry / Renewal Date (Leave blank to clear)
            </label>
            <input
              id="rem-date-input"
              type="date"
              className="lv-input"
              value={reminderDate}
              onChange={(e) => setReminderDate(e.target.value)}
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
