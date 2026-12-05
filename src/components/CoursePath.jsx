import { Link } from 'react-router-dom';
import Icon from './Icon';
import { COURSE_PAGE } from '../data/content';
/**
 * Course cards. Each course gets its own artwork (drawn here, so no picture with old text on it is needed)
 * and its own button text, which opens the enquiry form with that course already chosen.
 */
const ART = {
  mobile: { icons: ['mobile'], tone: 'cyan' },
  laptop: { icons: ['laptop'], tone: 'blue' },
  combo: { icons: ['mobile', 'laptop'], tone: 'saffron' },
  custom: { icons: ['sliders'], tone: 'green' },
  master: { icons: ['chip', 'bolt'], tone: 'gold' },
};
const TRACES = [
  ['M0 62 H112 L142 92 H236', 'p-cya', 0],
  ['M400 152 H300 L270 122 H196', 'p-wht', 1.4],
  ['M62 220 V172 L92 142 H168', 'p-saf', 2.6],
  ['M342 0 V50 L312 80 H252', 'p-grn', 0.8],
];
export function CourseArt({ kind, large = false }) {
  const a = ART[kind] || ART.mobile;
  return (
    <div className={`cart cart--${a.tone}${large ? ' cart--lg' : ''}`} aria-hidden="true">
      <svg className="cart__pcb" viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" focusable="false">
        <g className="pcb__base">{TRACES.map(([d], i) => <path key={i} d={d} pathLength="1000" />)}</g>
        <g className="pcb__pulses">{TRACES.map(([d, cls, delay], i) => <path key={i} className={`pulse ${cls}`} d={d} pathLength="1000" style={{ animationDelay: `${delay}s` }} />)}</g>
      </svg>
      <div className="cart__icons">{a.icons.map((i) => <span key={i} className="cart__ico"><Icon name={i} size={large ? 54 : 40} /></span>)}</div>
    </div>
  );
}
export function PathCard({ c, n, wide = false }) {
  const kind = c.kind || 'mobile';
  const master = kind === 'master';
  const href = `/courses/${c.slug}`;
  return (
    <article className={`pc pc--${kind}${wide ? ' pc--wide' : ''}`} data-reveal>
      <Link className="pc__art" to={href} aria-label={c.name} tabIndex={-1}>
        {c.image ? <img src={c.image} alt="" width="800" height="450" loading="lazy" /> : <CourseArt kind={kind} />}
        <span className="pc__no">{String(n).padStart(2, '0')}</span>
      </Link>
      <div className="pc__body">
        {c.level && <p className="pc__level">{master && <Icon name="lock" size={13} />} {c.level}</p>}
        <h3><Link to={href}>{c.name}</Link></h3>
        <p className="pc__sum">{c.summary}</p>
        {c.points.length > 0 && <ul className="pc__pts">{c.points.map((p) => <li key={p}><Icon name="check" size={16} /> {p}</li>)}</ul>}
        <dl className="pc__meta">
          <div><dt>Duration</dt><dd>{c.duration}</dd></div>
          <div><dt>Timing</dt><dd>{c.timing}</dd></div>
        </dl>
        <div className="pc__act">
          <Link className={`btn ${master ? 'btn--saffron' : 'btn--blue'}`} to={`/enquire?course=${c.slug}`}><span>{c.cta_label} <Icon name="arrow" size={16} /></span></Link>
          <Link className="link-arrow" to={href}>Course details <Icon name="arrow" size={16} /></Link>
        </div>
      </div>
    </article>
  );
}
const STARTER = new Set(['mobile', 'laptop', 'combo', '']);
/** The course list as a learning path: start here, then go further. */
export function CoursePath({ courses }) {
  const start = courses.filter((c) => STARTER.has(c.kind || ''));
  const more = courses.filter((c) => !STARTER.has(c.kind || ''));
  const no = (c) => courses.indexOf(c) + 1;
  return (
    <div className="cpath">
      {start.length > 0 && (
        <div className="cpath__grp">
          <header className="cpath__head" data-reveal>
            <span className="cpath__step">Start here</span>
            <h3>{COURSE_PAGE.pathStartTitle}</h3>
            <p>{COURSE_PAGE.pathStartLead}</p>
          </header>
          <div className="cpath__row cpath__row--3">{start.map((c) => <PathCard key={c.slug} c={c} n={no(c)} />)}</div>
        </div>
      )}
      {more.length > 0 && (
        <div className="cpath__grp">
          <header className="cpath__head" data-reveal>
            <span className="cpath__step cpath__step--up">Go further</span>
            <h3>{COURSE_PAGE.pathMoreTitle}</h3>
            <p>{COURSE_PAGE.pathMoreLead}</p>
          </header>
          <div className="cpath__row cpath__row--2">{more.map((c) => <PathCard key={c.slug} c={c} n={no(c)} wide />)}</div>
        </div>
      )}
    </div>
  );
}
/** Side-by-side summary for the Courses page. */
export function CompareTable({ courses }) {
  return (
    <div className="cmp" data-reveal>
      <table>
        <caption className="sr-only">Compare our courses</caption>
        <thead><tr><th scope="col">Course</th><th scope="col">Who it is for</th><th scope="col">Duration</th><th scope="col">Timing</th><th scope="col"><span className="sr-only">Apply</span></th></tr></thead>
        <tbody>
          {courses.map((c) => (
            <tr key={c.slug}>
              <th scope="row"><Link to={`/courses/${c.slug}`}>{c.name}</Link></th>
              <td>{c.level}</td>
              <td>{c.duration}</td>
              <td>{c.timing}</td>
              <td><Link className="btn btn--line btn--sm" to={`/enquire?course=${c.slug}`}><span>{c.cta_label}</span></Link></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
