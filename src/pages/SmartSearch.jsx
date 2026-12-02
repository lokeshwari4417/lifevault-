import React, { useMemo, useState } from 'react';
import { Search, X, Eye, FileSearch, Sparkles } from 'lucide-react';
import Button from '../components/common/Button.jsx';
import Badge from '../components/common/Badge.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import SearchHighlight from '../components/search/SearchHighlight.jsx';
import { searchDocuments } from '../services/searchService.js';
import { getExpiryStatus } from '../services/dateExtractionService.js';
import { CATEGORIES } from '../utils/constants.js';
import { formatDate, getCategoryBadgeClass, getShortFileType } from '../utils/formatters.js';

export default function SmartSearch({
  documents,
  query,
  onQueryChange,
  onPreviewDocument,
}) {
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [fileTypeFilter, setFileTypeFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');
  const [expiryFilter, setExpiryFilter] = useState('all');

  const suggestions = useMemo(() => {
    const kwSet = new Set();
    for (const doc of documents) {
      for (const kw of doc.keywords || []) {
        kwSet.add(kw);
      }
    }
    const defaults = ['passport', 'insurance', 'marksheet', 'invoice', 'pan', 'expiry'];
    for (const d of defaults) kwSet.add(d);
    return Array.from(kwSet).slice(0, 8);
  }, [documents]);

  const results = useMemo(
    () =>
      searchDocuments(documents, query, {
        category: categoryFilter,
        fileType: fileTypeFilter,
        dateFilter,
        expiryFilter,
      }),
    [documents, query, categoryFilter, fileTypeFilter, dateFilter, expiryFilter]
  );

  const handleClear = () => {
    onQueryChange('');
    setCategoryFilter('all');
    setFileTypeFilter('all');
    setDateFilter('all');
    setExpiryFilter('all');
  };

  const hasFilters =
    Boolean(query) ||
    categoryFilter !== 'all' ||
    fileTypeFilter !== 'all' ||
    dateFilter !== 'all' ||
    expiryFilter !== 'all';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div className="lv-page-header">
        <div>
          <h2 className="page-heading">Smart Document Search</h2>
          <p className="lv-page-subtitle">
            Search instantly across document titles, categories, extracted OCR text, keywords, and dates.
          </p>
        </div>
      </div>

      {/* Large Search Input & Filters */}
      <div className="lv-card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <div className="lv-input-with-icon" style={{ flex: 1, minWidth: 260 }}>
            <Search size={20} className="lv-input-icon" />
            <input
              type="search"
              className="lv-input"
              style={{ minHeight: 52, fontSize: 16, paddingLeft: 48 }}
              aria-label="Search vault documents"
              placeholder="Search by document name, OCR text, keyword, category, or YYYY-MM-DD..."
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
            />
          </div>

          {hasFilters && (
            <Button variant="secondary" onClick={handleClear}>
              <X size={16} />
              Clear All
            </Button>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
          <select
            className="lv-select"
            aria-label="Filter search by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="all">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            className="lv-select"
            aria-label="Filter search by upload date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          >
            <option value="all">Any Upload Date</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
          </select>

          <select
            className="lv-select"
            aria-label="Filter search by file type"
            value={fileTypeFilter}
            onChange={(e) => setFileTypeFilter(e.target.value)}
          >
            <option value="all">All File Types</option>
            <option value="PDF">PDF</option>
            <option value="JPG">JPG / JPEG</option>
            <option value="PNG">PNG</option>
          </select>

          <select
            className="lv-select"
            aria-label="Filter search by expiry status"
            value={expiryFilter}
            onChange={(e) => setExpiryFilter(e.target.value)}
          >
            <option value="all">All Expiry Statuses</option>
            <option value="expired">Expired</option>
            <option value="expiring_soon">Expiring Within 30 Days</option>
            <option value="valid">Valid</option>
          </select>
        </div>

        {/* Search Suggestions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span className="caption-text" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 700 }}>
            <Sparkles size={14} style={{ color: 'var(--purple-deep)' }} />
            Try searching:
          </span>
          {suggestions.map((term) => (
            <button
              key={term}
              type="button"
              className="lv-btn lv-btn-secondary lv-btn-sm"
              onClick={() => onQueryChange(term)}
            >
              {term}
            </button>
          ))}
        </div>
      </div>

      {/* Result Count */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="supporting-text" style={{ fontWeight: 700 }}>
          {results.length} matching document{results.length === 1 ? '' : 's'}
          {query.trim() ? ` for "${query.trim()}"` : ''}
        </span>
      </div>

      {/* Results List */}
      {results.length === 0 ? (
        <EmptyState
          icon={FileSearch}
          title="No Matching Documents Found"
          description="Try a different keyword, clear active filters, or check extracted OCR text on your uploaded documents."
          action={
            <Button variant="secondary" onClick={handleClear}>
              Clear Search & Filters
            </Button>
          }
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {results.map(({ doc, matchedFields, snippet }) => {
            const exp = getExpiryStatus(doc.confirmedExpiryDate);
            const fileType = getShortFileType(doc.mimeType, doc.originalFileName);
            return (
              <div key={doc.id} className="lv-card lv-card-interactive" style={{ padding: 22 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 14, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <h3 className="card-heading" style={{ marginBottom: 8 }}>
                      <SearchHighlight text={doc.displayName} query={query} />
                    </h3>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                      <span className={`lv-badge ${getCategoryBadgeClass(doc.category)}`}>
                        <SearchHighlight text={doc.category} query={query} />
                      </span>
                      <Badge variant="neutral">{fileType}</Badge>
                      <span className={`lv-badge ${exp.badgeClass}`}>
                        {exp.shortLabel || exp.label}
                      </span>
                      <span className="caption-text">Uploaded {formatDate(doc.uploadTimestamp)}</span>
                    </div>
                  </div>

                  <Button size="sm" variant="primary" onClick={() => onPreviewDocument(doc)}>
                    <Eye size={15} />
                    Open Document
                  </Button>
                </div>

                {matchedFields.length > 0 && (
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 12, alignItems: 'center' }}>
                    <span className="caption-text" style={{ fontWeight: 700 }}>Matched in:</span>
                    {matchedFields.map((field) => (
                      <Badge key={field} variant="sage">{field}</Badge>
                    ))}
                  </div>
                )}

                {snippet && (
                  <div
                    style={{
                      marginTop: 12,
                      padding: '12px 15px',
                      borderRadius: 12,
                      background: 'var(--bg-primary)',
                      border: '1px solid var(--border-color)',
                      fontSize: 14,
                      color: 'var(--text-secondary)',
                      lineHeight: 1.6,
                    }}
                  >
                    <SearchHighlight text={snippet} query={query} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
