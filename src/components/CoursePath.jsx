import { Link } from 'react-router-dom';
import Icon from './Icon';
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
    <article className="ccd" data-reveal>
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
        <Link className="btn btn--blue ccd__btn" to={href}><span>View course <Icon name="arrow" size={16} /></span></Link>
      </div>
    </article>
  );
}
export function CoursePath({ courses }) {
  return <div className="cgrid">{courses.map((c) => <PathCard key={c.slug} c={c} />)}</div>;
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
              <td>{c.level}</td>
              <td>{c.duration}</td>
              <td>{c.timing}</td>
              <td><Link className="btn btn--line btn--sm" to={`/courses/${c.slug}`}><span>View course</span></Link></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
