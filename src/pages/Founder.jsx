import { Fragment, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import HeroBackdrop from '../components/HeroBackdrop';
import Ambient from '../components/Ambient';
import Icon from '../components/Icon';
import useSeo from '../hooks/useSeo';
import { ABOUT, FOUNDER, PHOTOS } from '../data/content';
import { waLink } from '../data/site';
import { Button6 } from '../components/ui/button-6';

/** Short headings for the chapters of the founder's story. The paragraphs themselves come from the editable founder text. */
const CHAPTER_TITLES = ['Where it began', 'The mobile store', 'Still curious', 'Mastery', 'A big dream', 'The visionary', 'The first shop', 'A brand today'];
const FACTS = ['Since 2000', 'From Bilara, Rajasthan', 'Indiranagar, Bengaluru', '24,000 sq. ft. center'];

/** Draws the centre line of the timeline as the visitor scrolls down the chapters. */
function useScrollLine(ref) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = (vh * 0.55 - r.top) / r.height;
      el.style.setProperty('--p', String(Math.min(1, Math.max(0, p))));
      // each chapter / photo "wakes up" as it passes through the middle of the screen
      el.querySelectorAll('[data-f]').forEach((n) => {
        const b = n.getBoundingClientRect();
        const mid = b.top + b.height / 2;
        const d = Math.abs(mid - vh * 0.5) / (vh * 0.42);
        let f = Math.min(1, Math.max(0, 1 - d));
        f = f * f * (3 - 2 * f);
        if (mid < vh * 0.5) f = Math.max(f, 0.62); // chapters already read stay warm
        n.style.setProperty('--f', f.toFixed(3));
      });
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); if (raf) cancelAnimationFrame(raf); };
  }, [ref]);
}

export default function Founder() {
  useSeo({ path: 'dr-prakash-vishwakarma' });
  const line = useRef(null);
  useScrollLine(line);
  const chapters = [...FOUNDER.part1, ...FOUNDER.part2, ...FOUNDER.part3];
  // photo moments sit between chapters
  const moments = { 2: { src: PHOTOS.founderMain, alt: 'Dr Prakash Vishwakarma at work on his laptop' }, 5: { src: PHOTOS.aboutStory, alt: 'Dr Prakash Vishwakarma with his team at the center' } };
  return (
    <>
      {/* HERO: the founder stands out of a soft graphite backdrop */}
      <section className="fhero">
        <Ambient />
        <HeroBackdrop />
        <span className="fhero__ghost" aria-hidden="true">FOUNDER</span>
        <div className="container fhero__grid">
          <div className="fhero__copy">
            <nav className="fhero__crumb" aria-label="Breadcrumb"><Link to="/about-us">About Us</Link><span aria-hidden="true">/</span><span>The Founder</span></nav>
            <p className="eyebrow eyebrow--light">The founder</p>
            <h1 className="fhero__name"><span>Dr Prakash</span><em>Vishwakarma</em></h1>
            <p className="fhero__lead">“{FOUNDER.lead}”</p>
            <ul className="fhero__facts" aria-label="At a glance">{FACTS.map((f) => <li key={f}>{f}</li>)}</ul>
            <a className="fhero__cue" href="#story"><span className="fhero__cueline" aria-hidden="true" /> Read his story</a>
          </div>
          <div className="fhero__stage" aria-hidden="true">
            <span className="fhero__glow" />
            <span className="fhero__ring fhero__ring--1" /><span className="fhero__ring fhero__ring--2" />
            <img src={PHOTOS.aboutSpot} alt="" width="328" height="506" />
          </div>
        </div>
      </section>

      {/* THE STORY: chapters along a line that draws itself as you scroll */}
      <section className="sec fstory" id="story">
        <div className="container">
          <header className="head" data-reveal>
            <p className="eyebrow">His story</p>
            <h2>From a small shop to a 24,000 sq. ft. center</h2>
          </header>
          <div className="fj" ref={line}>
            <span className="fj__line" aria-hidden="true"><i /></span>
            {chapters.map((p, i) => (
              <Fragment key={p.slice(0, 24)}>
                <div className={`fj__item ${i % 2 ? 'fj__item--r' : 'fj__item--l'}`} data-f>
                  <span className="fj__node" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                  <article className="fj__card">
                    <span className="fj__ghost" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                    <p className="fj__k">Chapter {String(i + 1).padStart(2, '0')}</p>
                    <h3>{CHAPTER_TITLES[i] || `Chapter ${i + 1}`}</h3>
                    <p>{p}</p>
                  </article>
                </div>
                {moments[i] && moments[i].src && (
                  <figure className="fj__photo" data-f data-reveal>
                    <img src={moments[i].src} alt={moments[i].alt} width="1000" height="560" loading="lazy" />
                  </figure>
                )}
              </Fragment>
            ))}
          </div>
        </div>
      </section>

      {/* CLOSING WORDS over the team photo */}
      <section className="fqb" data-reveal aria-label="In his words">
        <div className="fqb__bg" style={{ backgroundImage: `url(${PHOTOS.founderBanner})` }} aria-hidden="true" />
        <div className="container fqb__in">
          <p className="fq__eyebrow">In his words</p>
          <blockquote className="fqb__q">
            <span className="fq__mark" aria-hidden="true">“</span>
            <p aria-label={ABOUT.quote}>{ABOUT.quote.split(' ').map((w, i) => <span key={i} className="fq__w" style={{ '--w': i }} aria-hidden="true">{w} </span>)}</p>
          </blockquote>
          <p className="fqb__by"><strong>Dr Prakash Vishwakarma</strong><span>Founder &amp; CEO</span></p>
          <div className="fqb__act">
            <Button6 variant="saffron" size="lg" to="/enquire">Enroll now <Icon name="arrow" size={18} /></Button6>
            <Button6 variant="glass" size="lg" href={waLink()} target="_blank" rel="noopener noreferrer"><Icon name="whatsapp" size={20} /> WhatsApp us</Button6>
          </div>
        </div>
      </section>
    </>
  );
}
