import React from 'react';
import { ShieldCheck, HelpCircle, Lock, Info } from 'lucide-react';
import Modal from '../common/Modal.jsx';
import Button from '../common/Button.jsx';

export default function HelpPrivacyModal({ mode, onClose }) {
  const isPrivacy = mode === 'privacy';

  return (
    <Modal
      isOpen={Boolean(mode)}
      onClose={onClose}
      title={isPrivacy ? 'Privacy & Security Architecture' : 'Help & Support Guide'}
      subtitle={
        isPrivacy
          ? 'How LifeVault processes and protects your documents locally'
          : 'Quick guide to using LifeVault modules effectively'
      }
      footer={
        <Button variant="primary" onClick={onClose}>
          Got It
        </Button>
      }
    >
      {isPrivacy ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="lv-alert lv-alert-success">
            <ShieldCheck size={20} style={{ flexShrink: 0, marginTop: 2 }} />
            <div style={{ fontSize: 13.5, lineHeight: 1.5 }}>
              <strong>100% Client-Side Document Processing:</strong> Uploaded files, OCR text,
              SHA-256 hashes, summaries, and expiry metadata stay strictly inside your browser.
              No documents are transmitted to cloud servers or external AI APIs.
            </div>
          </div>

          <div style={{ padding: 14, borderRadius: 12, border: '1px solid var(--border-color)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, marginBottom: 6 }}>
              <Lock size={16} style={{ color: 'var(--purple-primary)' }} />
              Local Storage Security Limitations
            </div>
            <ul style={{ margin: 0, paddingLeft: 18, color: 'var(--text-secondary)', fontSize: 13.5, lineHeight: 1.65 }}>
              <li>IndexedDB is browser-local storage and is <strong>not encrypted by default</strong>. Anyone with unlocked access to your OS user session and browser profile could inspect browser site data.</li>
              <li>LifeVault is a personal document organizer, not an official government document verification platform.</li>
              <li>IndexedDB is <strong>origin-specific</strong>: files stored on <code>localhost</code> do not automatically sync to a deployed Vercel domain or across devices. Use JSON Backup &amp; Restore to transfer your vault.</li>
              <li>Clearing browser data or changing devices removes IndexedDB files unless you export a backup package first.</li>
              <li>Exported PDF and CSV reports exclude raw OCR text by default to reduce accidental exposure.</li>
            </ul>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="lv-alert lv-alert-info">
            <HelpCircle size={20} style={{ flexShrink: 0, marginTop: 2 }} />
            <div style={{ fontSize: 13.5, lineHeight: 1.5 }}>
              Upload PDFs, JPG, or PNG files via <strong>Upload Documents</strong>. LifeVault extracts text locally using PDF.js & Tesseract.js, classifies using rule-based matching, and detects candidate dates for your confirmation.
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13.5, color: 'var(--text-secondary)' }}>
            <div><strong>OCR Scanner:</strong> Re-run OCR on any stored document, inspect confidence, edit text manually, and save corrections back to IndexedDB.</div>
            <div><strong>Expiry Calendar:</strong> Review expired, 7-day, 30-day, and 90-day upcoming renewals. In-app reminders appear whenever you open LifeVault (no backend email/SMS push).</div>
            <div><strong>Duplicate Finder:</strong> Uses Web Crypto SHA-256 hashing to detect exact byte-identical duplicate files.</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
              <Info size={15} style={{ color: 'var(--purple-primary)' }} />
              <span>Use <strong>Settings → Backup & Restore</strong> regularly to keep an offline JSON backup copy.</span>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
