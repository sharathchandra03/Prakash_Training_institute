import { useCallback, useEffect, useRef, useState } from 'react';

export const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Reveals every [data-cd] element inside the root once, the first time it scrolls into view.
 * Hidden states only exist while the root has data-anim, which is set here, so the content stays
 * visible if this script never runs.
 */
export function useCourseReveal(rootRef, key) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const els = [...root.querySelectorAll('[data-cd]')];
    if (reducedMotion() || !('IntersectionObserver' in window)) { els.forEach((el) => el.setAttribute('data-in', '')); return undefined; }
    root.setAttribute('data-anim', '');
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.setAttribute('data-in', ''); io.unobserve(en.target); }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });
    els.forEach((el) => io.observe(el));
    return () => { io.disconnect(); root.removeAttribute('data-anim'); els.forEach((el) => el.removeAttribute('data-in')); };
  }, [rootRef, key]);
}

/**
 * Tracks which section is being read. Clicking a menu item selects it at once and pauses the
 * scroll tracking until the smooth scroll has finished, so the indicator does not flicker.
 * getOffset returns the viewport y below which a section counts as "current".
 */
export function useScrollSpy(ids, getOffset) {
  const key = ids.join('|');
  const [active, setActive] = useState(ids[0]);
  const lock = useRef(false);
  const timer = useRef(0);
  const compute = useRef(() => {});
  useEffect(() => {
    let raf = 0;
    compute.current = () => {
      raf = 0;
      if (lock.current) return;
      const off = getOffset();
      let cur = ids[0];
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= off + 1) cur = id;
      }
      setActive(cur);
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(compute.current); };
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    compute.current();
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); cancelAnimationFrame(raf); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => {
    const done = () => { lock.current = false; clearTimeout(timer.current); compute.current(); };
    window.addEventListener('scrollend', done);
    return () => { window.removeEventListener('scrollend', done); clearTimeout(timer.current); };
  }, []);
  const select = useCallback((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    setActive(id);
    lock.current = true;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { lock.current = false; compute.current(); }, 1100);
    el.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
  }, []);
  return [active, select];
}
