import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { reducedMotion } from '../../hooks/useCourseUi';

/** Sticky section menu with one indicator that slides to the section being read. */
export default function CourseNavigation({ items, active, onSelect }) {
  const scroller = useRef(null);
  const track = useRef(null);
  const [ind, setInd] = useState({ x: 0, w: 0, on: false });
  const measure = useCallback(() => {
    const el = track.current?.querySelector('[aria-current="true"]');
    if (!el) return;
    // The first position is set without animation; the slide is switched on one frame later.
    setInd((p) => (p.x === el.offsetLeft && p.w === el.offsetWidth ? p : { x: el.offsetLeft, w: el.offsetWidth, on: p.on }));
    requestAnimationFrame(() => setInd((p) => (p.on ? p : { ...p, on: true })));
    const sc = scroller.current;
    if (sc && sc.scrollWidth > sc.clientWidth) {
      const left = el.offsetLeft - (sc.clientWidth - el.offsetWidth) / 2;
      sc.scrollTo({ left, behavior: reducedMotion() ? 'auto' : 'smooth' });
    }
  }, []);
  useLayoutEffect(() => { measure(); }, [active, items, measure]);
  useEffect(() => {
    if (!track.current || !('ResizeObserver' in window)) return undefined;
    const ro = new ResizeObserver(measure);
    ro.observe(track.current);
    document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, [measure]);
  return (
    <nav className="cd-nav" aria-label="Sections of this course" data-cd>
      <div className="cd-nav__scroll" ref={scroller}>
        <div className="cd-nav__track" ref={track}>
          <span className={`cd-nav__ind${ind.on ? ' is-on' : ''}`} style={{ width: ind.w, transform: `translateX(${ind.x}px)` }} aria-hidden="true" />
          {items.map((x) => (
            <a key={x.id} href={`#${x.id}`} className="cd-nav__link" aria-current={x.id === active ? 'true' : undefined}
              onClick={(e) => { e.preventDefault(); onSelect(x.id); }}>{x.title}</a>
          ))}
        </div>
      </div>
    </nav>
  );
}
