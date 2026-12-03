import { Link, useSearchParams } from 'react-router-dom';
import { CourseRow, CtaBand, PageHero } from '../components/Blocks';
import useSeo from '../hooks/useSeo';
import { FILTERS } from '../data/site';
import { useData } from '../lib/data';

export default function Courses() {
  useSeo({ path: 'courses' });
  const { courses } = useData();
  const [params] = useSearchParams();
  const filter = FILTERS[params.get('filter')] ? params.get('filter') : 'all';
  const list = courses.filter((c) => filter === 'all' || c.tags.includes(filter));

  return (
    <>
      <PageHero title="Our courses" lead="Advanced chip-level repair training for every device, with weekday and weekend batches." ghost="COURSES" variant={2} />
      <section className="sec">
        <div className="container">
          <div className="chips" role="group" aria-label="Filter courses">
            {Object.entries(FILTERS).map(([key, label]) => (
              <Link key={key} to={key === 'all' ? '/courses' : `/courses?filter=${key}`}
                className={`chip${key === filter ? ' is-active' : ''}`} aria-current={key === filter ? 'true' : undefined}>
                {label}
              </Link>
            ))}
          </div>
          <p className="count">{list.length} course{list.length === 1 ? '' : 's'}</p>
          <div className="rows">
            {list.map((c) => <CourseRow key={c.slug} c={c} n={courses.indexOf(c) + 1} />)}
          </div>
          {list.length === 0 && <p className="center muted">No courses match this filter. <Link to="/courses">Show all courses</Link>.</p>}
        </div>
      </section>
      <CtaBand />
    </>
  );
}
