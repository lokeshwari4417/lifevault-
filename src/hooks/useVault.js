import { useCallback, useEffect, useMemo, useState } from 'react';
import { dbApi } from '../services/db.js';
import {
  bulkUpdateDocumentCategory,
  deleteDocumentRecord,
  deleteMultipleDocuments,
  fetchAllActivities,
  fetchAllDocuments,
  logActivity,
  saveAnalyzedDocument,
  updateDocumentRecord,
} from '../services/documentService.js';
import { buildDuplicateGroups } from '../services/duplicateService.js';
import { getExpiryStatus } from '../services/dateExtractionService.js';
import { generateIsolatedDemoVault } from '../utils/demoData.js';

export function useVault(notify) {
  const [documents, setDocuments] = useState([]);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState(null);
  const [storageEstimate, setStorageEstimate] = useState({
    supported: false,
    usage: 0,
    quota: 0,
  });

  // Strictly isolated optional Demo Mode (never mixed with real IndexedDB documents)
  const [demoMode, setDemoMode] = useState(false);
  const [demoData, setDemoData] = useState({ documents: [], activities: [] });

  const refreshVault = useCallback(async () => {
    setLoading(true);
    setDbError(null);
    try {
      const [docs, acts, est] = await Promise.all([
        fetchAllDocuments(),
        fetchAllActivities(),
        dbApi.getStorageEstimate(),
      ]);
      setDocuments(docs);
      setActivities(acts);
      setStorageEstimate(est);
    } catch (err) {
      setDbError(err?.message || 'Unable to load local IndexedDB storage.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshVault();
  }, [refreshVault]);

  const toggleDemoMode = useCallback(
    async (enabled) => {
      if (enabled) {
        const generated = await generateIsolatedDemoVault();
        setDemoData(generated);
        setDemoMode(true);
        notify?.(
          'Demo Mode enabled using isolated in-memory sample documents. Your real vault remains untouched.',
          'info',
          'Demo Mode Active'
        );
      } else {
        setDemoMode(false);
        setDemoData({ documents: [], activities: [] });
        notify?.('Returned to your local IndexedDB vault.', 'success', 'Real Vault Active');
      }
    },
    [notify]
  );

  const activeDocuments = demoMode ? demoData.documents : documents;
  const activeActivities = demoMode ? demoData.activities : activities;

  const saveDocument = useCallback(
    async (analyzed, overrides) => {
      if (demoMode) {
        notify?.(
          'Turn off Demo Mode in Settings before saving real personal documents.',
          'warning',
          'Demo Mode Active'
        );
        return null;
      }
      const saved = await saveAnalyzedDocument(analyzed, overrides);
      await refreshVault();
      return saved;
    },
    [demoMode, notify, refreshVault]
  );

  const updateDocument = useCallback(
    async (docId, updates) => {
      if (demoMode) {
        setDemoData((prev) => ({
          ...prev,
          documents: prev.documents.map((d) =>
            d.id === docId
              ? { ...d, ...updates, lastModifiedTimestamp: new Date().toISOString() }
              : d
          ),
        }));
        return;
      }
      await updateDocumentRecord(docId, updates);
      await refreshVault();
    },
    [demoMode, refreshVault]
  );

  const togglePinDocument = useCallback(
    async (doc) => {
      if (!doc) return;
      const nextPinned = !doc.pinned;
      await updateDocument(doc.id, {
        pinned: nextPinned,
        userConfirmed: doc.userConfirmed,
      });
      notify?.(
        nextPinned ? `Pinned "${doc.displayName}" to Favourites.` : `Unpinned "${doc.displayName}".`,
        'success'
      );
    },
    [notify, updateDocument]
  );

  const deleteDocument = useCallback(
    async (docId) => {
      if (demoMode) {
        setDemoData((prev) => ({
          ...prev,
          documents: prev.documents.filter((d) => d.id !== docId),
        }));
        return;
      }
      await deleteDocumentRecord(docId);
      await refreshVault();
    },
    [demoMode, refreshVault]
  );

  const bulkDelete = useCallback(
    async (docIds) => {
      if (demoMode) {
        const setIds = new Set(docIds);
        setDemoData((prev) => ({
          ...prev,
          documents: prev.documents.filter((d) => !setIds.has(d.id)),
        }));
        return;
      }
      await deleteMultipleDocuments(docIds);
      await refreshVault();
    },
    [demoMode, refreshVault]
  );

  const bulkMoveCategory = useCallback(
    async (docIds, category) => {
      if (demoMode) {
        const setIds = new Set(docIds);
        setDemoData((prev) => ({
          ...prev,
          documents: prev.documents.map((d) =>
            setIds.has(d.id) ? { ...d, category, userConfirmed: true } : d
          ),
        }));
        return;
      }
      await bulkUpdateDocumentCategory(docIds, category);
      await refreshVault();
    },
    [demoMode, refreshVault]
  );

  const recordActivity = useCallback(
    async (type, message, docName = '') => {
      if (demoMode) return;
      await logActivity(type, message, docName);
      const acts = await fetchAllActivities();
      setActivities(acts);
    },
    [demoMode]
  );

  const clearEntireVault = useCallback(async () => {
    await dbApi.clearAllStores();
    await refreshVault();
  }, [refreshVault]);

  const duplicateGroups = useMemo(
    () => buildDuplicateGroups(activeDocuments),
    [activeDocuments]
  );

  const stats = useMemo(() => {
    const categoriesSet = new Set();
    let totalBytes = 0;
    let expiredCount = 0;
    let expiringSoonCount = 0; // <= 30 days (within 7 + within 30)
    let expiring7Count = 0;
    let expiring30Count = 0;
    let expiring90Count = 0;
    let validCount = 0;
    let noExpiryCount = 0;

    for (const doc of activeDocuments) {
      if (doc.category) categoriesSet.add(doc.category);
      totalBytes += doc.fileSize || 0;
      const exp = getExpiryStatus(doc.confirmedExpiryDate);
      if (exp.code === 'expired') expiredCount += 1;
      else if (exp.code === 'expiring_7') {
        expiring7Count += 1;
        expiringSoonCount += 1;
      } else if (exp.code === 'expiring_30') {
        expiring30Count += 1;
        expiringSoonCount += 1;
      } else if (exp.code === 'expiring_90') {
        expiring90Count += 1;
        validCount += 1;
      } else if (exp.code === 'valid') {
        validCount += 1;
      } else {
        noExpiryCount += 1;
      }
    }

    const duplicateFilesCount = duplicateGroups.reduce(
      (sum, g) => sum + g.duplicates.length,
      0
    );

    return {
      totalDocuments: activeDocuments.length,
      totalCategories: categoriesSet.size,
      totalBytes,
      expiredCount,
      expiringSoonCount,
      expiring7Count,
      expiring30Count,
      expiring90Count,
      validCount,
      noExpiryCount,
      duplicateFilesCount,
      duplicateGroupCount: duplicateGroups.length,
    };
  }, [activeDocuments, duplicateGroups]);

  const expiryAlerts = useMemo(() => {
    return activeDocuments
      .map((doc) => ({ doc, status: getExpiryStatus(doc.confirmedExpiryDate) }))
      .filter(
        ({ status }) =>
          status.code === 'expired' ||
          status.code === 'expiring_7' ||
          status.code === 'expiring_30'
      )
      .sort((a, b) => (a.status.daysRemaining ?? 9999) - (b.status.daysRemaining ?? 9999));
  }, [activeDocuments]);

  return {
    documents: activeDocuments,
    realDocumentCount: documents.length,
    activities: activeActivities,
    loading,
    dbError,
    storageEstimate,
    duplicateGroups,
    stats,
    expiryAlerts,
    demoMode,
    toggleDemoMode,
    refreshVault,
    saveDocument,
    updateDocument,
    togglePinDocument,
    deleteDocument,
    bulkDelete,
    bulkMoveCategory,
    recordActivity,
    clearEntireVault,
  };
}
