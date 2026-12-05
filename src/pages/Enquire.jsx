import { Link, useSearchParams } from 'react-router-dom';
import { PageHero } from '../components/Blocks';
import { EnrolForm } from '../components/Forms';
import useSeo from '../hooks/useSeo';
import { SITE } from '../data/site';
import { useData } from '../lib/data';

export default function Enquire() {
  useSeo({ path: 'enquire' });
  const { courses, courseBySlug } = useData();
  const [params] = useSearchParams();
  const sel = courseBySlug(params.get('course') || '');
  const selected = sel?.name || '';
  const LEAD = {
    custom: 'Tell us the topics you want to learn. We will plan your syllabus, class days and timings with you.',
    master: 'Master Level is for experienced technicians. Tell us about your repair experience and we will advise you honestly.',
  };

  return (
    <>
      <PageHero title={sel ? sel.cta_label : 'Enrol now'} lead={LEAD[sel?.kind] || (sel ? `${sel.name}. Fill in the form and our team will call you with batch dates and the course fee.` : 'Tell us which course you want. Our team will call you with batch dates and fees.')} ghost="ENROL" variant={3} />
      <section className="sec">
        <div className="container enrol">
          <div className="panel" data-reveal>
            <h2>Enrolment request</h2>
            <EnrolForm course={selected} kind={sel?.kind} key={selected} />
          </div>
          <aside className="enrol__side">
            <h2>What happens next</h2>
            <ol className="steps">
              <li data-reveal><strong>We call you back</strong><span>to understand your goals and experience.</span></li>
              <li data-reveal><strong>You choose a batch</strong><span>weekday or weekend, and confirm the course.</span></li>
              <li data-reveal><strong>We confirm your batch and fee</strong><span>and you start training.</span></li>
            </ol>
            <h3>Our courses</h3>
            <ul className="fees">
              {courses.map((c) => <li key={c.slug}><Link to={`/enquire?course=${c.slug}`}>{c.name}</Link></li>)}
            </ul>
            <p className="muted">Prefer to talk now? Call <a href={`tel:${SITE.phones[0].tel}`}>{SITE.phones[0].label}</a>.</p>
          </aside>
        </div>
      </section>
    </>
  );
}
