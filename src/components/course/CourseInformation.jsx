import Icon from '../Icon';
import { courseFacts } from '../../lib/courseContent';

/** "Course at a Glance": only facts that exist for this course are listed. */
export default function CourseInformation({ c }) {
  const rows = courseFacts(c);
  return (
    <div className="cd-info">
      <h2 className="cd-info__h" data-cd><Icon name="chip" size={22} /> Course at a Glance</h2>
      <ul className="cd-info__rows">
        {rows.map((r, i) => (
          <li key={r.key} className={`cd-row cd-row--${r.key}`} data-cd style={{ '--i': i + 1 }}>
            <span className="cd-row__ico"><Icon name={r.icon} size={20} /></span>
            <div className="cd-row__txt">
              <span className="cd-row__label">{r.label}</span>
              {r.timings ? (
                <ul className="cd-times">
                  {r.timings.map((t) => (
                    <li key={t.time + t.days}>
                      <span className="cd-row__val">{t.time}</span>
                      {(t.kind || t.days) && <span className="cd-times__d">{[t.kind, t.days].filter(Boolean).join(' · ')}</span>}
                    </li>
                  ))}
                </ul>
              ) : r.badge ? (
                <span className={`cd-badge cd-badge--${r.badge}`}>{r.value}</span>
              ) : <span className="cd-row__val">{r.value}</span>}
            </div>
          </li>
        ))}
      </ul>
      {c.kind === 'master' && <p className="notfresh cd-info__note"><Icon name="lock" size={16} /> Not for freshers. Please tell us about your repair experience when you apply.</p>}
    </div>
  );
}
