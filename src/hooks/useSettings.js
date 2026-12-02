import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_PREFERENCES } from '../utils/constants.js';

const STORAGE_KEY = 'lifevault_preferences_v1';

function loadPreferences() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PREFERENCES };
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_PREFERENCES, ...parsed, theme: 'light' };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function useSettings() {
  const [preferences, setPreferences] = useState(loadPreferences);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
    } catch {
      // Ignore storage write issues in restricted private modes
    }
    document.documentElement.setAttribute('data-font-size', preferences.fontSize || 'normal');
    document.documentElement.setAttribute(
      'data-animations',
      preferences.animationsEnabled ? 'on' : 'off'
    );
  }, [preferences]);

  const updatePreference = useCallback((key, value) => {
    setPreferences((prev) => ({
      ...prev,
      [key]: key === 'theme' ? 'light' : value,
    }));
  }, []);

  const resetPreferences = useCallback(() => {
    setPreferences({ ...DEFAULT_PREFERENCES });
  }, []);

  return {
    preferences,
    updatePreference,
    resetPreferences,
  };
}
