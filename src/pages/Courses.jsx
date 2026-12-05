import { Link, useSearchParams } from 'react-router-dom';
import Icon from '../components/Icon';
import { CtaBand, PageHero } from '../components/Blocks';
import { CompareTable, CoursePath } from '../components/CoursePath';
import useSeo from '../hooks/useSeo';
import { FILTERS, SITE, waLink } from '../data/site';
import { COURSE_PAGE } from '../data/content';
import { useData } from '../lib/data';
const CHIPS = ['all', 'mobile', 'laptop', 'advanced'];
export default function Courses() {
  useSeo({ path: 'courses' });
  const { courses } = useData();
  const [params] = useSearchParams();
  const filter = FILTERS[params.get('filter')] ? params.get('filter') : 'all';
  const list = courses.filter((c) => filter === 'all' || c.tags.includes(filter));
  const chips = CHIPS.includes(filter) ? CHIPS : [...CHIPS, filter];
  return (
    <>
      <PageHero title="Our courses" lead="Learn mobile repair, laptop repair or both. Plan your own course, or move up to Master Level." ghost="COURSES" variant={2} />
      <section className="sec">
        <div className="container">
          <div className="chips" role="group" aria-label="Filter courses">
            {chips.map((key) => (
              <Link key={key} to={key === 'all' ? '/courses' : `/courses?filter=${key}`}
                className={`chip${key === filter ? ' is-active' : ''}`} aria-current={key === filter ? 'true' : undefined}>
                {FILTERS[key]}
              </Link>
            ))}
          </div>
          {list.length > 0 ? <CoursePath courses={list} /> : <p className="center muted">No courses match this filter. <Link to="/courses">Show all courses</Link>.</p>}
        </div>
      </section>
      <section className="sec sec--tint">
        <div className="container">
          <header className="head" data-reveal><p className="eyebrow">At a glance</p><h2>{COURSE_PAGE.compareTitle}</h2></header>
          <CompareTable courses={courses} />
          <div className="help" data-reveal>
            <span className="help__orb help__orb--1" aria-hidden="true" />
            <span className="help__orb help__orb--2" aria-hidden="true" />
            <div className="help__copy">
              <h3>{COURSE_PAGE.helpTitle}</h3>
              <p>{COURSE_PAGE.helpText}</p>
            </div>
            <div className="help__act">
              <Link className="btn btn--saffron" to="/enquire"><span>Ask our counsellor <Icon name="arrow" size={16} /></span></Link>
              <a className="btn btn--line" href={`tel:${SITE.phones[0].tel}`}><span><Icon name="phone" size={16} /> {SITE.phones[0].label}</span></a>
              <a className="btn btn--line" href={waLink('Hi, please help me choose the right course.')} target="_blank" rel="noopener noreferrer"><span><Icon name="whatsapp" size={16} /> WhatsApp</span></a>
            </div>
          </div>
        </div>
      </section>
      <CtaBand />
    </>
  );
}
