import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api } from '../utils/api';

const SiteContext = createContext(null);

export const SiteProvider = ({ children }) => {
  const [siteContent, setSiteContent] = useState(null);
  const [properties, setProperties] = useState([]);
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchSiteData = useCallback(async () => {
    try {
      setLoading(true);
      const [contentRes, propsRes] = await Promise.all([
        api.get('/site-content'),
        api.get('/properties?limit=100'),
      ]);
      setSiteContent(contentRes.data.content);
      setProperties(propsRes.data.properties || []);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load website data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSiteData();
  }, [fetchSiteData]);

  const toggleWishlist = (id) => {
    setWishlist((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      localStorage.setItem('sunlight_wishlist', JSON.stringify(next));
      return next;
    });
  };

  const toggleCompare = (id) => {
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
  };

  return (
    <SiteContext.Provider
      value={{
        siteContent,
        setSiteContent,
        properties,
        setProperties,
        loading,
        error,
        refreshSiteData: fetchSiteData,
        wishlist,
        toggleWishlist,
        compareList,
        toggleCompare,
      }}
    >
      {children}
    </SiteContext.Provider>
  );
};

export const useSite = () => {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error('useSite must be used inside SiteProvider');
  return ctx;
};
