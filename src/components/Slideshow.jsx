import { useCallback, useEffect, useRef, useState } from 'react';
import Icon from './Icon';
const DELAY = 5200;
/** Photo slideshow: fades between slides, autoplays, pauses on hover/focus, swipe and arrow keys work. */
export default function Slideshow({ slides }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const drag = useRef(null);
  const n = slides.length;
  const go = useCallback((to) => setI(((to % n) + n) % n), [n]);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const on = (e) => setReduced(e.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  const playing = !paused && !reduced && n > 1;
  useEffect(() => {
    if (!playing) return undefined;
    const t = setTimeout(() => go(i + 1), DELAY);
    return () => clearTimeout(t);
  }, [playing, i, go]);
  useEffect(() => { if (i >= n) setI(0); }, [n, i]);
  const onKey = (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(i + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(i - 1); }
  };
  const down = (e) => { drag.current = e.clientX; };
  const up = (e) => {
    if (drag.current === null) return;
    const dx = e.clientX - drag.current;
    drag.current = null;
    if (Math.abs(dx) > 50) go(i + (dx < 0 ? 1 : -1));
  };
  if (!n) return null;
  return (
    <div className="slides" role="region" aria-roledescription="carousel" aria-label="Photos of our center" tabIndex={0} onKeyDown={onKey}
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <div className="slides__stage" onPointerDown={down} onPointerUp={up} onPointerCancel={() => { drag.current = null; }}>
        {slides.map((s, k) => (
          <figure key={s.src + k} className={`slide${k === i ? ' is-on' : ''}`} aria-hidden={k !== i} role="group" aria-roledescription="slide" aria-label={`${k + 1} of ${n}`}>
            <img src={s.src} alt={s.caption || ''} loading={k === 0 ? 'eager' : 'lazy'} draggable="false" width="1000" height="667" />
            {s.caption && <figcaption>{s.caption}</figcaption>}
          </figure>
        ))}
        {n > 1 && (
          <>
            <button type="button" className="slides__arrow slides__arrow--prev" aria-label="Previous photo" onClick={() => go(i - 1)}><Icon name="arrow" size={22} /></button>
            <button type="button" className="slides__arrow slides__arrow--next" aria-label="Next photo" onClick={() => go(i + 1)}><Icon name="arrow" size={22} /></button>
          </>
        )}
      </div>
      {n > 1 && (
        <div className="slides__dots" role="group" aria-label="Choose a photo">
          {slides.map((s, k) => (
            <button key={s.src + k} type="button" className={k === i ? 'is-on' : ''} aria-label={`Photo ${k + 1}`} aria-current={k === i} onClick={() => go(k)}>
              {k === i && playing && <span key={i} className="slides__fill" style={{ animationDuration: `${DELAY}ms` }} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
