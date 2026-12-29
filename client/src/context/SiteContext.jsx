import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import { api, fetchAllProperties } from '../utils/api';

const SiteContext = createContext(null);
const SITE_CACHE_KEY = 'sunlight_site_cache_v2';
const CACHE_TTL_MS = 5 * 60 * 1000;

const readCachedSiteData = () => {
  try {
    const raw = localStorage.getItem(SITE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.siteContent || !Array.isArray(parsed.properties)) return null;
    return parsed;
  } catch {
    return null;
  }
};

export const SiteProvider = ({ children }) => {
  const initialCache = readCachedSiteData();
  const [siteContent, setSiteContent] = useState(initialCache?.siteContent || null);
  const [properties, setProperties] = useState(initialCache?.properties || []);
  const [wishlist, setWishlist] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('sunlight_wishlist') || '[]');
    } catch {
      return [];
    }
  });
  const [compareList, setCompareList] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('sunlight_compare') || '[]');
    } catch {
      return [];
    }
  });
  const [areaUnit, setUnit] = useState(() => localStorage.getItem('sunlight_area_unit') || '');
  const setAreaUnit = useCallback((unit) => {
    setUnit(unit);
    localStorage.setItem('sunlight_area_unit', unit);
  }, []);
  const [loading, setLoading] = useState(!initialCache);
  const [error, setError] = useState('');

  const fetchSiteData = useCallback(async (force = false) => {
    const cached = readCachedSiteData();
    const isCacheFresh = cached && Date.now() - (cached.savedAt || 0) < CACHE_TTL_MS;
    if (!cached) {
      setLoading(true);
    }

    try {
      const [contentRes, nextProps] = await Promise.all([api.get('/site-content'), fetchAllProperties({ view: 'card' })]);
      const nextContent = contentRes.data.content;
      setSiteContent(nextContent);
      setProperties(nextProps);
      setError('');
      try {
        localStorage.setItem(
          SITE_CACHE_KEY,
          JSON.stringify({ siteContent: nextContent, properties: nextProps, savedAt: Date.now() })
        );
      } catch {
        // Ignore storage quota errors
      }
    } catch (err) {
      if (!isCacheFresh || force) {
        setError(err.response?.data?.message || 'Unable to load website data');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSiteData();
  }, [fetchSiteData]);

  const toggleWishlist = useCallback((id) => {
    setWishlist((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      localStorage.setItem('sunlight_wishlist', JSON.stringify(next));
      return next;
    });
  }, []);

  const toggleCompare = useCallback((id) => {
    setCompareList((prev) => {
      let next;
      if (prev.includes(id)) {
        next = prev.filter((item) => item !== id);
      } else {
        next = prev.length >= 3 ? [...prev.slice(1), id] : [...prev, id];
      }
      localStorage.setItem('sunlight_compare', JSON.stringify(next));
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({
      siteContent,
      setSiteContent,
      properties,
      setProperties,
      loading,
      error,
      refreshSiteData: () => fetchSiteData(true),
      wishlist,
      toggleWishlist,
      areaUnit,
      setAreaUnit,
      compareList,
      toggleCompare,
    }),
    [siteContent, properties, loading, error, fetchSiteData, wishlist, toggleWishlist, areaUnit, setAreaUnit, compareList, toggleCompare]
  );

  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
};

export const useSite = () => {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error('useSite must be used inside SiteProvider');
  return ctx;
};
