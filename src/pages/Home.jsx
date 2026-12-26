import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon';
import HeroBackdrop from '../components/HeroBackdrop';
import Ambient from '../components/Ambient';
import CallButton from '../components/ui/cue-glossy-slider-call-button';
import { CoursePath } from '../components/CoursePath';
import { CtaBand, EventPhoto, FaqList, ReviewCard } from '../components/Blocks';
import { CallbackForm } from '../components/Forms';
import useSeo from '../hooks/useSeo';
import { EVENT_PHOTOS, GALLERY, HERO_SLIDES, INTERESTS, JOURNEY, LANGUAGES, REVIEWS, SITE, WHY } from '../data/site';
import { HOME, PHOTOS } from '../data/content';
import { useData } from '../lib/data';
import { Button6 } from '../components/ui/button-6';

/** Shows the heading with one phrase in the accent colour. */
function Highlighted({ text, mark }) {
  const i = mark ? text.indexOf(mark) : -1;
  if (i < 0) return text;
  return <>{text.slice(0, i)}<span className="hl">{mark}</span>{text.slice(i + mark.length)}</>;
}
const HERO_DELAY = 3000;
/** The arched photo frame in the banner. Pictures change every 3 seconds (not when "reduce motion" is on). */
// Per-device accents, drawn from the active theme so they follow data-theme
const SLOT_COLORS = ['var(--color-accent-text)', 'var(--color-heading)', 'var(--green-ink)', 'color-mix(in srgb, var(--color-accent-text) 55%, var(--color-heading))'];
function HeroPhotos({ slides }) {
  const [i, setI] = useState(0);
  const [hold, setHold] = useState(false);
  const [reduced, setReduced] = useState(false);
  const n = slides.length;
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const on = (e) => setReduced(e.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  useEffect(() => {
    if (n < 2 || hold || reduced) return undefined;
    const t = setTimeout(() => setI((x) => (x + 1) % n), HERO_DELAY);
    return () => clearTimeout(t);
  }, [i, n, hold, reduced]);
  if (!n) return null;
  const cur = slides[i % n];
  const pad = (x) => String(x).padStart(2, '0');
  return (
    <figure className="die" aria-roledescription="carousel" aria-label="Photos of our founder and our center"
      onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)}>
      <div className="die__body">
        <div className="die__photo">
          <span className="die__c die__c--tl" aria-hidden="true" /><span className="die__c die__c--tr" aria-hidden="true" />
          <span className="die__c die__c--bl" aria-hidden="true" /><span className="die__c die__c--br" aria-hidden="true" />
          {slides.map((s, k) => (
            <img key={s.src + k} className={k === i ? 'is-on' : ''} src={s.src} alt={k === i ? `${s.title}. ${s.text}` : ''} aria-hidden={k !== i}
              style={{ objectPosition: s.focus || '50% 30%' }} width="1000" height="667" loading={k === 0 ? 'eager' : 'lazy'} fetchPriority={k === 0 ? 'high' : undefined} />
          ))}
          <span className="die__tint" aria-hidden="true" />
          {i > 0 && <span key={i} className="die__scan" aria-hidden="true" />}
        </div>
        <figcaption className="die__plate" aria-live="off">
          <strong key={`t${i}`}>{cur.title}</strong>
          <span key={`s${i}`}>{cur.text}</span>
          {n > 1 && <em aria-hidden="true">{pad(i + 1)} / {pad(n)}</em>}
        </figcaption>
        {n > 1 && (
          <div className="die__bars" role="group" aria-label="Choose a photo">
            {slides.map((s, k) => <button key={s.src + k} type="button" className={k === i ? 'is-on' : ''} aria-label={`Photo ${k + 1}`} aria-current={k === i} onClick={() => setI(k)} />)}
          </div>
        )}
      </div>
    </figure>
  );
}

const EDGE_ICONS = ['laptop', 'language', 'award', 'calendar'];

export default function Home() {
  useSeo({ path: '' });
  const { courses, settings } = useData();
  const founded = Number(settings.founded_year) || 2000;
  const years = new Date().getFullYear() - founded;
  const stats = [
    { value: `${years}+`, label: 'Years of experience', note: `Since ${founded}` },
    { value: settings.students_trained, label: 'Students trained', note: 'Across India and abroad' },
    { value: String(courses.length), label: 'Hands-on courses', note: 'Mobile, iPhone, laptop, MacBook' },
    { value: String(LANGUAGES.length), label: 'Teaching languages', note: 'Learn in your own language' },
  ];
  const rowA = GALLERY.slice(0, 10);
  const rowB = GALLERY.slice(10);

  return (
    <>
      {/* HERO: graphite surface with soft ambient light */}
      <section className="hero">
        <Ambient variant="hero" />
        <HeroBackdrop />
        <div className="hero__clear" aria-hidden="true" />
        <div className="container hero__grid">
          <div className="hero__in">
            <p className="eyebrow eyebrow--light">Since {founded} · Indiranagar, Bengaluru</p>
            <h1 className="hero__title"><Highlighted text={HOME.heroTitle} mark={HOME.heroHighlight} /></h1>
            <p className="hero__lead">{HOME.heroLead}</p>
            <div className="hero__act">
              <Button6 variant="saffron" size="lg" to="/courses">Browse Courses <Icon name="arrow" size={18} /></Button6>
              <CallButton size="lg" href={`tel:${SITE.phones[0].tel}`} label={SITE.phones[0].label} ariaLabel={`Call ${SITE.phones[0].label}`} />
            </div>
            <p className="hero__tag">{SITE.tagline}</p>
          </div>
          <HeroPhotos slides={HERO_SLIDES} />
        </div>
        <div className="langs" aria-label="Languages of instruction">
          <div className="langs__track">
            {[...LANGUAGES, ...LANGUAGES].map((l, i) => <span key={i} aria-hidden={i >= LANGUAGES.length}>{l}</span>)}
          </div>
        </div>
      </section>

      {/* STATS as bench-meter readouts */}
      <section className="meters" aria-label="Our numbers">
        <div className="container meters__grid">
          {stats.map((s) => (
            <div className="meter" key={s.label} data-reveal>
              <span className="meter__lcd">{s.value}</span>
              <span className="meter__label">{s.label}</span>
              <span className="meter__note">{s.note}</span>
            </div>
          ))}
        </div>
      </section>

      {/* COURSES: the five courses as a learning path */}
      <section className="sec courses-sec" id="courses">
        <div className="container">
          <header className="head head--split" data-reveal>
            <div>
              <p className="eyebrow">{HOME.coursesEyebrow}</p>
              <h2>{HOME.coursesTitle}</h2>
            </div>
            <p className="head--split__lead">{HOME.coursesLead}</p>
          </header>
          <CoursePath courses={courses} />
          <p className="center"><Button6 variant="line" to="/courses">Compare all courses <Icon name="arrow" size={16} /></Button6></p>
        </div>
      </section>
      {/* AREA OF INTEREST: device slots */}
      <section className="sec sec--tint interest">
        <div className="container">
          <header className="head" data-reveal>
            <p className="eyebrow">Find your path</p>
            <h2>{HOME.interestTitle}</h2>
            <p>{HOME.interestLead}</p>
          </header>
          <div className="slots">
            {INTERESTS.map((it, i) => {
              const n = courses.filter((c) => c.tags.includes(it.tag)).length;
              return (
                <Link key={it.tag} className="slot spot" to={`/courses?filter=${it.tag}`} data-reveal style={{ '--d': `${i * 80}ms`, '--ac': SLOT_COLORS[i % SLOT_COLORS.length] }}>
                  <span className="slot__pin" aria-hidden="true" />
                  <span className="slot__wm" aria-hidden="true">{it.label}</span>
                  <span className="slot__stage" aria-hidden="true"><i /><i /><img src={it.img} alt="" width="120" height="120" loading="lazy" /></span>
                  <span className="slot__name">{it.label}</span>
                  <span className="slot__count">{n} course{n === 1 ? '' : 's'}</span>
                  <span className="slot__go"><Icon name="arrow" size={18} /></span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ABOUT: the journey as a trace roadmap */}
      <section className="sec journey journey--tight">
        <div className="container">
          <div className="journey__head">
            <div data-reveal>
              <p className="eyebrow">{HOME.aboutTitle}</p>
              <h2>From a small Indiranagar shop to a 24,000 sq. ft. training center</h2>
              <p>{HOME.aboutText}</p>
              <ul className="mini-stats">
                <li><strong>{founded}</strong><span>Founded</span></li>
                <li><strong>{settings.students_trained}</strong><span>Students trained</span></li>
                <li><strong>{LANGUAGES.length}</strong><span>Languages</span></li>
              </ul>
              <div className="row-act">
                <Button6 variant="blue" to="/about-us">Discover More <Icon name="arrow" size={16} /></Button6>
                <Link className="link-arrow" to="/dr-prakash-vishwakarma">Meet the founder <Icon name="arrow" size={16} /></Link>
              </div>
            </div>
            <div className="about-collage" data-reveal>
              <div className="about-collage__grid">
                <img src={PHOTOS.homeAbout1} alt="Award ceremony with the Prakash Training Institute team" width="300" height="300" loading="lazy" />
                <img src={PHOTOS.homeAbout2} alt="Trainees at a Prakash Training Institute workshop" width="300" height="300" loading="lazy" />
                <img src={PHOTOS.homeAbout3} alt="A trainer demonstrating mobile repair equipment" width="300" height="300" loading="lazy" />
                <img src={PHOTOS.homeAbout4} alt="Founder Prakash Vishwakarma presenting an award" width="300" height="300" loading="lazy" />
              </div>
              <span className="about-collage__badge"><strong>100%</strong>Placement<br />&amp; result focus</span>
            </div>
          </div>
          <ol className="road">
            {JOURNEY.map((j, i) => (
              <li key={j.title} className="road__step" data-reveal style={{ '--d': `${i * 90}ms` }}>
                <span className="road__node" aria-hidden="true" />
                <span className="road__when">{j.year}</span>
                <strong>{j.title}</strong>
                <span>{j.text}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* WHAT GIVES US AN EDGE */}
      <section className="sec edge">
        <div className="container">
          <header className="head edge__head" data-reveal>
            <p className="eyebrow">Why Prakash Training Institute</p>
            <h2>{HOME.edgeTitle}</h2>
          </header>
          <div className="edge__grid">
            <div className="edge__col">
              {HOME.edge.slice(0, 2).map((x, i) => (
                <div className="edge__item spot" key={x.label} data-reveal>
                  <span className="edge__ico"><Icon name={EDGE_ICONS[i]} size={22} /></span>
                  <strong>{x.value}</strong><span className="edge__label">{x.label}</span><p>{x.text}</p>
                </div>
              ))}
            </div>
            <div className="edge__mid" data-reveal>
              <div className="edge__stage">
                <span className="edge__ring edge__ring--1" aria-hidden="true" />
                <span className="edge__ring edge__ring--2" aria-hidden="true" />
                <span className="edge__ring edge__ring--3" aria-hidden="true" />
                <span className="edge__ring edge__ring--4" aria-hidden="true" />
                <img src={PHOTOS.homeWithUs} alt="A student using a phone, with a Get Started With Us button" width="489" height="607" loading="lazy" />
                <Link className="edge__cta" to="/enquire" aria-label="Get started with us"><span className="sr-only">Get started with us</span></Link>
              </div>
            </div>
            <div className="edge__col">
              {HOME.edge.slice(2).map((x, i) => (
                <div className="edge__item spot" key={x.label} data-reveal>
                  <span className="edge__ico"><Icon name={EDGE_ICONS[i + 2]} size={22} /></span>
                  <strong>{x.value}</strong><span className="edge__label">{x.label}</span><p>{x.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
      {/* GALLERY: two drifting rows */}
      <section className="sec reel" aria-label={HOME.galleryTitle}>
        <div className="container">
          <header className="head head--split" data-reveal>
            <div>
              <p className="eyebrow">Inside the center</p>
              <h2>{HOME.galleryTitle}</h2>
            </div>
            <Button6 variant="line" to="/gallery">Open gallery <Icon name="arrow" size={16} /></Button6>
          </header>
        </div>
        <div className="reel__row"><div className="reel__track">{[...rowA, ...rowA].map((src, i) => <img key={i} src={src} alt="" loading="lazy" width="320" height="220" />)}</div></div>
        <div className="reel__row reel__row--rev"><div className="reel__track">{[...rowB, ...rowB].map((src, i) => <img key={i} src={src} alt="" loading="lazy" width="320" height="220" />)}</div></div>
      </section>

      {/* WHY: cards on a graphite surface */}
      <section className="sec sec--navy board">
        <Ambient />
        <div className="container">
          <header className="head head--light" data-reveal>
            <p className="eyebrow eyebrow--light">{HOME.whyEyebrow}</p>
            <h2>{HOME.whyTitle}</h2>
            <p>{HOME.whyLead}</p>
          </header>
          <div className="comps">
            {WHY.map((w, i) => (
              <div className="comp spot" key={w.title} data-reveal style={{ '--d': `${i * 90}ms` }}>
                <span className="comp__code">{w.code}</span>
                <img src={w.img} alt="" width="64" height="64" loading="lazy" />
                <h3>{w.title}</h3>
                <p>{w.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* VOICES */}
      <section className="sec sec--tint">
        <div className="container">
          <header className="head head--split" data-reveal>
            <div>
              <p className="eyebrow">Reviews</p>
              <h2>{HOME.reviewsTitle}</h2>
            </div>
            {settings.google_reviews_url && (
              <a className="google" href={settings.google_reviews_url} target="_blank" rel="noopener noreferrer">
                <img src="/static/people/google.png" alt="Google" width="90" height="30" loading="lazy" />
                <span>{HOME.googleLabel}</span> <Icon name="arrow" size={16} />
              </a>
            )}
          </header>
          <div className="reviews">
            {REVIEWS.map((r) => <ReviewCard key={r.text.slice(0, 20)} r={r} />)}
            {EVENT_PHOTOS.map((p) => <EventPhoto key={p.src} p={p} />)}
          </div>
        </div>
      </section>

      {/* FIND US NEARBY + COUNSELLOR */}
      <section className="sec counsel">
        <div className="container counsel__grid">
          <div className="counsel__copy" data-reveal>
            <p className="eyebrow">{HOME.nearbyEyebrow}</p>
            <h2>{HOME.nearbyTitle}</h2>
            <ul className="ticks">
              {HOME.nearbyPoints.map((p) => <li key={p}><Icon name="check" size={20} /> {p}</li>)}
            </ul>
            <p className="counsel__addr"><Icon name="pin" size={20} /> {SITE.address}</p>
            <div className="row-act">
              <Button6 variant="blue" to="/enquire#visit">Explore Centers <Icon name="arrow" size={16} /></Button6>
              <Button6 variant="line" to="/enquire#visit">Book a Visit</Button6>
            </div>
          </div>
          <div className="counsel__side">
            <div className="panel" data-reveal>
              <h3>Request a Callback</h3>
              <p className="muted">Leave your number. A counsellor will help you choose the right course.</p>
              <CallbackForm />
            </div>
          </div>
        </div>
        <span className="radar" aria-hidden="true"><i /><u /></span>
      </section>

      {/* FAQ */}
      <section className="sec sec--navy faqsec">
        <Ambient />
        <svg className="faqsec__net" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <path className="t1" d="M0 120 H260 L320 180 H640 L700 120 H1200" />
          <path className="t2" d="M0 360 H180 L240 300 H520 L580 360 H900 L960 420 H1200" />
          <path className="t3" d="M0 600 H340 L400 540 H760 L820 600 H1200" />
          <path className="t4" d="M300 0 V140 L360 200 V420 L300 480 V700" />
          <path className="t5" d="M900 0 V200 L840 260 V480 L900 540 V700" />
          <circle cx="320" cy="180" r="5" /><circle cx="700" cy="120" r="5" /><circle cx="580" cy="360" r="5" />
          <circle cx="960" cy="420" r="5" /><circle cx="400" cy="540" r="5" /><circle cx="840" cy="260" r="5" />
        </svg>
        <span className="faqsec__q" aria-hidden="true">?</span>
        <div className="container faqs">
          <header className="faqs__head" data-reveal>
            <p className="eyebrow eyebrow--light">FAQ</p>
            <h2>Got questions? <span className="hl">We have answers.</span></h2>
            <p className="faqs__lead">{HOME.faqLead}</p>
            <ul className="faqs__stats">
              <li><strong>30</strong><span>days per chip-level course</span></li>
              <li><strong>{settings.students_trained}</strong><span>students trained</span></li>
              <li><strong>2000</strong><span>teaching since</span></li>
            </ul>
            <div className="faqs__cta">
              <Button6 variant="saffron" to="/enquire#visit">Ask us something else <Icon name="arrow" size={16} /></Button6>
              <a className="link-arrow" href={`tel:${SITE.phones[0].tel}`}>{SITE.phones[0].label}</a>
            </div>
          </header>
          <div><FaqList /></div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
