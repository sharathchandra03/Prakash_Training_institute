import { useEffect } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import Icon from '../components/Icon';
import { PageHero } from '../components/Blocks';
import { EnrolForm } from '../components/Forms';
import useSeo from '../hooks/useSeo';
import { OPTIONS, SITE, waLink } from '../data/site';
import { useContactEmail, useData } from '../lib/data';

export default function Enquire() {
  useSeo({ path: 'enquire' });
  const { courses, courseBySlug } = useData();
  const email = useContactEmail();
  const [params] = useSearchParams();
  const { hash } = useLocation();
  useEffect(() => { if (hash) setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60); }, [hash]);
  const sel = courseBySlug(params.get('course') || '');
  const selected = sel?.name || '';
  const LEAD = {
    custom: 'Tell us the topics you want to learn. We will plan your syllabus, class days and timings with you.',
    master: 'Master Level is for experienced technicians. Tell us about your repair experience and we will advise you honestly.',
  };

  return (
    <>
      <PageHero title={sel ? sel.cta_label : 'Enrol now'} lead={LEAD[sel?.kind] || (sel ? `${sel.name}. Fill in the form and our team will call you with batch dates and the course fee.` : 'Tell us which course you want. Our team will call you with batch dates and fees.')} ghost="ENROL" variant={3} />
      <section className="sec enrol-sec">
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
      <section className="sec sec--tint visit" id="visit">
        <div className="container">
          <header className="head" data-reveal><p className="eyebrow">Visit us</p><h2>Find our training center</h2></header>
          <div className="visit__grid">
            <div className="visit__info">
              <div className="ccard-mini ccard-mini--wide" data-reveal>
                <Icon name="pin" size={26} /><span><small>Our address</small><span>{SITE.address}</span><a className="link-arrow" href={SITE.mapLink} target="_blank" rel="noopener noreferrer">Open in Google Maps <Icon name="arrow" size={16} /></a></span>
              </div>
              <a className="ccard-mini spot" href={`tel:${SITE.phones[0].tel}`} data-reveal>
                <Icon name="phone" size={26} /><span><small>Call us</small>{SITE.phones.map((p) => <strong key={p.tel}>{p.label}</strong>)}</span>
              </a>
              {OPTIONS.whatsapp.show && (
                <a className="ccard-mini spot" href={waLink()} target="_blank" rel="noopener noreferrer" data-reveal>
                  <Icon name="whatsapp" size={26} /><span><small>WhatsApp</small><strong>Chat with us</strong></span>
                </a>
              )}
              <a className="ccard-mini ccard-mini--wide spot" href={`mailto:${email}`} data-reveal>
                <Icon name="mail" size={26} /><span><small>Email</small><strong className="nowrap">{email}</strong></span>
              </a>
              <div className="ccard-mini ccard-mini--wide" data-reveal>
                <Icon name="clock" size={26} /><span><small>Class timings</small>{SITE.classTimings.map((t, i) => (i === 0 ? <strong key={t}>{t}</strong> : <span key={t}>{t}</span>))}</span>
              </div>
            </div>
            <div className="visit__map" data-reveal>
              <iframe title="Prakash Cellular Service Training Center on Google Maps" src={SITE.mapEmbed} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
