import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Fades elements with [data-reveal] in as they scroll into view.
 * Runs again on every route change. Content stays visible if IntersectionObserver is missing.
 */
export default function useReveal() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    const els = document.querySelectorAll('[data-reveal]:not(.is-in)');
    if (!('IntersectionObserver' in window)) { els.forEach((el) => el.classList.add('is-in')); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [pathname, search]);
}
