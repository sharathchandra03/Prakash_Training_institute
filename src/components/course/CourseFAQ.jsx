import { useId, useRef, useState } from 'react';
import { FAQS } from '../../data/site';

/** Accordion with one question open at a time. Arrow keys, Home and End move between questions. */
export default function CourseFAQ({ items = FAQS }) {
  const uid = useId();
  const [open, setOpen] = useState(0);
  const btns = useRef([]);
  if (!items?.length) return null;
  const onKey = (e, i) => {
    const n = items.length;
    const to = { ArrowDown: (i + 1) % n, ArrowUp: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    btns.current[to]?.focus();
  };
  return (
    <section id="faq" className="cd-sec cd-faq" aria-labelledby="faq-h">
      <h2 id="faq-h" className="cd-h2" data-cd>Frequently Asked Questions</h2>
      <div className="cd-acc">
        {items.map(([q, a], i) => {
          const on = open === i;
          return (
            <div key={q} data-cd style={{ '--i': i }}>
            <div className={`cd-acc__item${on ? ' is-open' : ''}`}>
              <h3>
                <button type="button" id={`${uid}-q${i}`} ref={(el) => { btns.current[i] = el; }} aria-expanded={on} aria-controls={`${uid}-a${i}`}
                  onClick={() => setOpen(on ? -1 : i)} onKeyDown={(e) => onKey(e, i)}>
                  <span>{q}</span>
                  <span className="cd-acc__pm" aria-hidden="true"><i /><i /></span>
                </button>
              </h3>
              <div className="cd-acc__panel" id={`${uid}-a${i}`} role="region" aria-labelledby={`${uid}-q${i}`} inert={!on}>
                <div><p>{a}</p></div>
              </div>
            </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
