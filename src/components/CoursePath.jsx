import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from './Icon';
import { Button6 } from './ui/button-6';
/** Plain course card: picture, name, short text, duration and one "View course" button. The details and the enquiry button are on the course page. */
const FALLBACK_ICON = { mobile: 'mobile', laptop: 'laptop', combo: 'chip', custom: 'sliders', master: 'bolt' };
/** Shown only when a course has no picture yet. */
export function CourseArt({ kind, large = false }) {
  return (
    <div className={`cart${large ? ' cart--lg' : ''}`} aria-hidden="true">
      <span className="cart__ico"><Icon name={FALLBACK_ICON[kind] || 'chip'} size={large ? 54 : 40} /></span>
    </div>
  );
}
export function PathCard({ c }) {
  const href = `/courses/${c.slug}`;
  return (
    <article className="ccd">
      <Link className="ccd__img" to={href} tabIndex={-1} aria-hidden="true">
        {c.image ? <img src={c.image} alt="" width="800" height="450" loading="lazy" /> : <CourseArt kind={c.kind} />}
      </Link>
      <div className="ccd__body">
        <h3><Link to={href}>{c.name}</Link></h3>
        <p className="ccd__sum">{c.summary}</p>
        <ul className="ccd__meta">
          <li><Icon name="calendar" size={16} /> {c.duration}</li>
          {c.level && <li><Icon name="users" size={16} /> {c.level}</li>}
        </ul>
        <Button6 variant="blue" className="ccd__btn" to={href}>View course <Icon name="arrow" size={16} /></Button6>
      </div>
    </article>
  );
}
/**
 * Courses in one line that slides sideways (arrows, swipe, mouse wheel or keyboard).
 * Add as many courses as you like: the line just gets longer, the page never grows taller.
 */
export function CoursePath({ courses }) {
  const track = useRef(null);
  const [st, setSt] = useState({ prev: false, next: false, w: 100, x: 0 });
  const measure = useCallback(() => {
    const t = track.current;
    if (!t) return;
    const max = t.scrollWidth - t.clientWidth;
    setSt({ prev: t.scrollLeft > 4, next: t.scrollLeft < max - 4, w: max > 4 ? (t.clientWidth / t.scrollWidth) * 100 : 100, x: max > 4 ? (t.scrollLeft / t.scrollWidth) * 100 : 0 });
    const el = t.closest('.cslider');
    if (el) el.style.setProperty('--cslider-img-mid', `${t.getBoundingClientRect().height / 2}px`);
  }, []);
  useEffect(() => {
    const t = track.current;
    if (!t) return;
    const ro = new ResizeObserver(measure);
    ro.observe(t);
    const imgEl = t.querySelector('.ccd__img');
    if (imgEl) ro.observe(imgEl);
    measure();
    const raf = requestAnimationFrame(measure);
    return () => { ro.disconnect(); cancelAnimationFrame(raf); };
  }, [measure, courses.length]);
  const step = () => {
    const card = track.current?.querySelector('.ccd');
    return card ? card.getBoundingClientRect().width + 24 : 320;
  };
  const go = (dir) => track.current?.scrollBy({ left: dir * step(), behavior: 'smooth' });
  const onKey = (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
  };
  const scrollable = st.prev || st.next;
  return (
    <div className="cslider">
      {scrollable && (
        <>
          <button type="button" className="cslider__btn cslider__btn--prev" aria-label="Previous courses" onClick={() => go(-1)} disabled={!st.prev}><Icon name="arrow" size={20} /></button>
          <button type="button" className="cslider__btn cslider__btn--next" aria-label="Next courses" onClick={() => go(1)} disabled={!st.next}><Icon name="arrow" size={20} /></button>
        </>
      )}
      <div className="cslider__track" ref={track} onScroll={measure} onKeyDown={onKey} tabIndex={0} role="region" aria-roledescription="carousel" aria-label="Our courses">
        {courses.map((c) => <PathCard key={c.slug} c={c} />)}
      </div>
      {scrollable && <div className="cslider__bar" aria-hidden="true"><span style={{ width: `${st.w}%`, left: `${st.x}%` }} /></div>}
    </div>
  );
}
/** Side-by-side summary for the Courses page. */
export function CompareTable({ courses }) {
  return (
    <div className="cmp" data-reveal>
      <table>
        <caption className="sr-only">Compare our courses</caption>
        <thead><tr><th scope="col">Course</th><th scope="col">Who it is for</th><th scope="col">Duration</th><th scope="col">Timing</th><th scope="col"><span className="sr-only">Details</span></th></tr></thead>
        <tbody>
          {courses.map((c) => (
            <tr key={c.slug}>
              <th scope="row"><Link to={`/courses/${c.slug}`}>{c.name}</Link></th>
              <td data-label="Who it is for"><span className={`cmp__lvl${/beginner/i.test(c.level) ? ' cmp__lvl--beg' : /experienced|advanced/i.test(c.level) ? ' cmp__lvl--pro' : ''}`}>{c.level}</span></td>
              <td data-label="Duration"><span className="cmp__it"><Icon name="calendar" size={15} /><span>{c.duration}</span></span></td>
              <td data-label="Timing">{String(c.timing).split(' · ').map((t) => <span className="cmp__it" key={t}><Icon name="clock" size={15} /><span>{t}</span></span>)}</td>
              <td className="cmp__go"><Button6 variant="line" size="sm" to={`/courses/${c.slug}`}>View course <Icon name="arrow" size={14} /></Button6></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
