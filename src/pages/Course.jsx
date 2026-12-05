import { Link, Navigate, useParams } from 'react-router-dom';
import Icon from '../components/Icon';
import { MiniBoard } from '../components/Pcb';
import { CtaBand, FaqList, VideoPreview } from '../components/Blocks';
import { CourseArt, PathCard } from '../components/CoursePath';
import { CallbackForm } from '../components/Forms';
import useSeo from '../hooks/useSeo';
import { REDIRECTS, SITE, waLink } from '../data/site';
import { heroCss } from '../data/heroStyle';
import { useData } from '../lib/data';
import NotFound from './NotFound';

/** Cuts the course text at each heading so every part gets its own section and menu link. */
function splitSections(html) {
  const parts = String(html || '').split(/<h2>/i);
  const out = [];
  if (parts[0].trim()) out.push({ id: 'overview', title: 'Overview', html: parts[0] });
  parts.slice(1).forEach((p, i) => {
    const [title, ...rest] = p.split(/<\/h2>/i);
    const clean = title.replace(/<[^>]+>/g, '').trim();
    out.push({ id: `s${i + 1}-${clean.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`, title: clean, html: rest.join('</h2>') });
  });
  return out;
}
export default function Course() {
  const { slug } = useParams();
  const { courses, courseBySlug, ready, live } = useData();
  const c = courseBySlug(slug);
  const target = c ? null : REDIRECTS[`/courses/${slug}`];
  useSeo(c ? { title: c.name, description: c.summary, path: `courses/${c.slug}` } : { title: 'Page not found', noindex: true });
  if (target) return <Navigate to={target} replace />;
  if (!c) return ready || !live ? <NotFound /> : null;

  const related = courses.filter((x) => x.slug !== c.slug).slice(0, 3);
  const n = courses.indexOf(c) + 1;
  const hero = heroCss(c.hero_style);
  const heroImg = c.hero_image || c.image;
  const intro = splitSections(c.intro_html);
  const sections = [...intro.map((x) => ({ id: x.id, title: x.title })), { id: 'benefits', title: 'Benefits' }, ...(c.youtube_id ? [{ id: 'preview', title: 'Preview' }] : []), { id: 'faq', title: 'FAQ' }];

  return (
    <>
      <section className="chero" style={hero.section}>
        {c.banner && hero.s.bg_show ? <div className="chero__bg" style={{ backgroundImage: `url(${c.banner})`, ...hero.bg }} aria-hidden="true" /> : null}
        <MiniBoard variant={(n % 4) + 1} />
        <div className="container chero__grid">
          <div className="chero__copy">
            <nav className="crumbs" aria-label="Breadcrumb">
              <Link to="/">Home</Link><span className="crumbs__sep">/</span>
              <Link to="/courses">Courses</Link><span className="crumbs__sep">/</span>
              <span aria-current="page">{c.name}</span>
            </nav>
            <p className="eyebrow eyebrow--light">Course {String(n).padStart(2, '0')}{c.level ? ` · ${c.level}` : ''}</p>
            <h1>{c.name}</h1>
            <p className="lead">{c.subtitle}</p>
            <p className="chero__summary">{c.summary}</p>
            <div className="hero__act">
              <Link className="btn btn--saffron btn--lg" to={`/enquire?course=${c.slug}`}><span>{c.cta_label} <Icon name="arrow" size={18} /></span></Link>
              <a className="btn btn--glass btn--lg" href={waLink(`Hi, I want to know about the ${c.name}`)} target="_blank" rel="noopener noreferrer"><span><Icon name="whatsapp" size={18} /> Ask on WhatsApp</span></a>
            </div>
          </div>
          {hero.s.img_show ? (
            <figure className={`screen screen--${hero.s.img_frame}`}>
              <div className="screen__clip">
                {heroImg ? <img src={heroImg} alt={c.name} width="800" height="450" style={hero.img} /> : <CourseArt kind={c.kind || 'mobile'} large />}
              </div>
            </figure>
          ) : null}
        </div>
        <div className="container">
          <dl className="readouts">
            <div><dt><Icon name="calendar" size={18} /> Course Duration</dt><dd>{c.duration}</dd></div>
            <div><dt><Icon name="clock" size={18} /> Timings</dt><dd>{c.timing}</dd></div>
            {c.level && <div><dt><Icon name="award" size={18} /> Level</dt><dd>{c.level}</dd></div>}
            <div><dt><Icon name="language" size={18} /> Languages</dt><dd>7 languages</dd></div>
          </dl>
        </div>
      </section>

      <section className="sec">
        <div className="container course">
          <div className="course__main">
            <nav className="snav" aria-label="Sections of this course">
              {sections.map((x) => <a key={x.id} href={`#${x.id}`} onClick={(e) => { e.preventDefault(); document.getElementById(x.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}>{x.title}</a>)}
            </nav>
            {/* course text is trusted, sanitised text from the institute's own database or admin panel */}
            {intro.map((x) => (
              <section key={x.id} id={x.id} className="csec">
                {x.title !== 'Overview' && <h2>{x.title}</h2>}
                <div className="prose" dangerouslySetInnerHTML={{ __html: x.html }} />
              </section>
            ))}
            <section id="benefits" className="csec">
              <h2>Benefits Of Our Training Course</h2>
              <ul className="benefits">
                {c.benefits.map((b) => <li key={b} data-reveal><Icon name="check" size={20} /> {b}</li>)}
              </ul>
            </section>
            {c.youtube_id && (
              <section id="preview" className="csec">
                <h2>Watch a course preview</h2>
                <VideoPreview id={c.youtube_id} title={`${c.name} preview`} />
              </section>
            )}
          </div>
          <aside className="course__side">
            <div className="panel panel--fee">
              <p className="eyebrow">Course information</p>
              <dl className="info">
                <div><dt><Icon name="calendar" size={16} /> Course Duration</dt><dd>{c.duration}</dd></div>
                <div><dt><Icon name="clock" size={16} /> Timings</dt><dd>{c.timing}</dd></div>
                {c.level && <div><dt><Icon name="award" size={16} /> Level</dt><dd>{c.level}</dd></div>}
              </dl>
              {c.kind === 'master' && <p className="notfresh"><Icon name="lock" size={16} /> Not for freshers. Please tell us about your repair experience when you apply.</p>}
              <Link className="btn btn--saffron btn--block" to={`/enquire?course=${c.slug}`}><span>{c.cta_label} <Icon name="arrow" size={18} /></span></Link>
              <p className="panel__note">Fill a short form and our team will call you with batch dates and the course fee.</p>
              <div className="panel__sep" />
              <h3>Request a Callback</h3>
              <p className="panel__note panel__note--lead">Quick contact. Share your details and we will confirm the next batch date and the course fee.</p>
              <CallbackForm course={c.name} button="Submit" withComment />
              <div className="panel__sep" />
              <div className="side-contact">
                {SITE.phones.map((p) => <a key={p.tel} href={`tel:${p.tel}`}><Icon name="phone" size={18} /> {p.label}</a>)}
              </div>
            </div>
          </aside>
        </div>
      </section>

      <section id="faq" className="sec csec cfaq">
        <div className="container">
          <header className="head" data-reveal><p className="eyebrow">FAQ</p><h2>Common questions</h2></header>
          <div className="cfaq__list"><FaqList /></div>
        </div>
      </section>
      <section className="sec sec--tint">
        <div className="container">
          <header className="head" data-reveal><p className="eyebrow">Keep exploring</p><h2>Other courses you may like</h2></header>
          <div className="grid3">{related.map((r) => <PathCard key={r.slug} c={r} />)}</div>
        </div>
      </section>
      <CtaBand />
    </>
  );
}
