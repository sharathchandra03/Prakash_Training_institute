import { useSearchParams } from 'react-router-dom';
import { PageHero } from '../components/Blocks';
import { EnrolForm } from '../components/Forms';
import useSeo from '../hooks/useSeo';
import { SITE, rupees } from '../data/site';
import { useData } from '../lib/data';

export default function Enquire() {
  useSeo({ path: 'enquire' });
  const { courses, courseBySlug } = useData();
  const [params] = useSearchParams();
  const selected = courseBySlug(params.get('course') || '')?.name || '';

  return (
    <>
      <PageHero title="Enrol now" lead="Tell us which course you want. Our team will call you with batch dates and fees." ghost="ENROL" variant={3} />
      <section className="sec">
        <div className="container enrol">
          <div className="panel" data-reveal>
            <h2>Enrolment request</h2>
            <EnrolForm course={selected} key={selected} />
          </div>
          <aside className="enrol__side">
            <h2>What happens next</h2>
            <ol className="steps">
              <li data-reveal><strong>We call you back</strong><span>to understand your goals and experience.</span></li>
              <li data-reveal><strong>You choose a batch</strong><span>weekday or weekend, and confirm the course.</span></li>
              <li data-reveal><strong>Reserve your seat</strong><span>with the token fee and start training.</span></li>
            </ol>
            <h3>Course token fees</h3>
            <ul className="fees">
              {courses.map((c) => <li key={c.slug}><span>{c.name}</span><strong>{rupees(c.token_fee)}</strong></li>)}
            </ul>
            <p className="muted">Prefer to talk now? Call <a href={`tel:${SITE.phones[0].tel}`}>{SITE.phones[0].label}</a>.</p>
          </aside>
        </div>
      </section>
    </>
  );
}
