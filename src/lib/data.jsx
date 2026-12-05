import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, setCsrf } from './api';
import snapshot from '../data/courses.json';
import { OPTIONS, SITE } from '../data/site';
import { applyOverrides } from '../data/overrides';

const SITE_EMAIL = SITE.email;

/**
 * Site data from the API (courses, trainers, settings, edited website text).
 * Starts with a bundled snapshot so pages render instantly and still work if the API is down.
 */
const DataCtx = createContext(null);

const FALLBACK = {
  courses: snapshot,
  instructors: [],
  settings: { students_trained: '3,000+', founded_year: '2000', google_reviews_url: '', contact_email: '', ga_id: '' },
  live: false,
};

export function DataProvider({ children }) {
  const [data, setData] = useState(FALLBACK);
  const [ready, setReady] = useState(false);

  const load = useCallback(async () => {
    try {
      const j = await api('/bootstrap');
      setCsrf(j.csrf);
      applyOverrides(j.content || {});
      setFavicon();
      setData({ ...FALLBACK, ...j, settings: { ...FALLBACK.settings, ...j.settings }, live: true });
      loadAnalytics(j.settings?.ga_id);
    } catch {
      setData((d) => ({ ...d, live: false }));
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const value = useMemo(() => ({
    ...data,
    ready,
    reload: load,
    courseBySlug: (slug) => data.courses.find((c) => c.slug === slug),
  }), [data, ready, load]);

  // Wait for the saved text so visitors never see the built-in text flash and change.
  if (!ready) return <div className="boot" aria-hidden="true" />;
  return <DataCtx.Provider value={value}>{children}</DataCtx.Provider>;
}

export const useData = () => useContext(DataCtx);

/** Public contact email: Admin > Settings, falling back to the default in site.js. */
export const useContactEmail = () => useContext(DataCtx).settings.contact_email || SITE_EMAIL;

/** Uses the favicon chosen in Admin > Site settings. */
function setFavicon() {
  const href = OPTIONS.favicon;
  if (!href) return;
  let link = document.head.querySelector('link[rel="icon"]');
  if (!link) { link = document.createElement('link'); link.rel = 'icon'; document.head.appendChild(link); }
  link.href = href;
}
/** Loads Google Analytics only when an ID is set in Admin > Settings. */
function loadAnalytics(id) {
  if (!id || window.__gaLoaded) return;
  window.__gaLoaded = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() { window.dataLayer.push(arguments); }; // eslint-disable-line prefer-rest-params
  window.gtag('js', new Date());
  window.gtag('config', id, { send_page_view: false });
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  document.head.appendChild(s);
  if (!window.location.pathname.startsWith('/admin')) window.gtag('event', 'page_view', { page_path: window.location.pathname + window.location.search });
}
