import React from 'react';
import {
  Fingerprint,
  GraduationCap,
  Landmark,
  ShieldPlus,
  HeartPulse,
  Home,
  Briefcase,
  Receipt,
  FolderOpen,
  ArrowUpRight,
} from 'lucide-react';
import { CATEGORIES, CATEGORY_META } from '../../utils/constants.js';

const ICON_MAP = {
  Fingerprint,
  GraduationCap,
  Landmark,
  ShieldPlus,
  HeartPulse,
  Home,
  Briefcase,
  Receipt,
  FolderOpen,
};

export default function CategoryGalleryCard({ documents, onSelectCategory }) {
  return (
    <div className="lv-card">
      <div className="lv-card-header">
        <div className="lv-card-title-group">
          <h3 className="section-heading">Category Gallery</h3>
          <span className="supporting-text">
            Browse your personal vault organized across 9 curated collections
          </span>
        </div>
      </div>

      <div className="lv-category-gallery">
        {CATEGORIES.map((category) => {
          const meta = CATEGORY_META[category];
          const Icon = ICON_MAP[meta.icon] || FolderOpen;
          const count = documents.filter((d) => d.category === category).length;

          return (
            <button
              key={category}
              type="button"
              className="lv-category-tile"
              onClick={() => onSelectCategory(category)}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  width: '100%',
                }}
              >
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 14,
                    background: meta.softBg,
                    color: meta.textColor,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Icon size={21} />
                </div>
                <ArrowUpRight size={16} style={{ color: 'var(--text-muted)' }} />
              </div>

              <div>
                <div style={{ fontWeight: 700, fontSize: 15.5, color: 'var(--text-primary)' }}>
                  {meta.shortLabel}
                </div>
                <div className="caption-text" style={{ marginTop: 2 }}>
                  {count} document{count === 1 ? '' : 's'}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
