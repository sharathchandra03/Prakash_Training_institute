import { useEffect } from 'react';
import SEO from '../data/seo.json';
import { SEO_EDIT } from '../data/site';

/**
 * Keeps the title, description, canonical URL and robots tag right while visitors move between pages.
 * The server (api/page.php) writes the same tags into the first HTML response from the same seo.json,
 * so search engines and link previews get them without running JavaScript.
 */
export default function useSeo({ title, description, path = '', noindex = false }) {
  const page = SEO_EDIT.pages[path] || SEO.pages[path] || {};
  const t = title ?? page.title ?? '';
  const d = description ?? page.description ?? '';
  useEffect(() => {
    const full = t ? `${t} | ${SEO.shortName}` : SEO.defaultTitle;
    const url = `${window.location.origin}/${path}`;
    document.title = full;
    const meta = (attr, key, value) => {
      let el = document.head.querySelector(`meta[${attr}="${key}"]`);
      if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el); }
      el.setAttribute('content', value);
    };
    if (d) { meta('name', 'description', d); meta('property', 'og:description', d); }
    meta('property', 'og:title', full);
    meta('property', 'og:url', url);
    // Pages kept out of search (login, 404, admin) get no canonical link.
    let link = document.head.querySelector('link[rel="canonical"]');
    if (noindex) link?.remove();
    else {
      if (!link) { link = document.createElement('link'); link.rel = 'canonical'; document.head.appendChild(link); }
      link.href = url;
    }
    // A robots tag marked data-keep (staging domains) is never removed.
    let robots = document.head.querySelector('meta[name="robots"]:not([data-keep])');
    if (noindex) {
      if (!robots) { robots = document.createElement('meta'); robots.name = 'robots'; document.head.appendChild(robots); }
      robots.content = 'noindex, follow';
    } else if (robots) robots.remove();
  }, [t, d, path, noindex]);
}
