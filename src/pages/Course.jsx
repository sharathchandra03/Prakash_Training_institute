import { Link, Navigate, useParams } from 'react-router-dom';
import Icon from '../components/Icon';
import HeroBackdrop from '../components/HeroBackdrop';
import Ambient from '../components/Ambient';
import { CtaBand } from '../components/Blocks';
import { CourseArt, PathCard } from '../components/CoursePath';
import CourseDetailsLayout from '../components/course/CourseDetailsLayout';
import useSeo from '../hooks/useSeo';
import { REDIRECTS, waLink } from '../data/site';
import { heroCss } from '../data/heroStyle';
import { useData } from '../lib/data';
import { parseTimings } from '../lib/courseContent';
import NotFound from './NotFound';
import { Button6 } from '../components/ui/button-6';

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

  return (
    <>
      <section className="chero" style={hero.section}>
        {c.banner && hero.s.bg_show ? <div className="chero__bg" style={{ backgroundImage: `url(${c.banner})`, ...hero.bg }} aria-hidden="true" /> : null}
        <Ambient />
        <HeroBackdrop />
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
              <Button6 variant="saffron" size="lg" to={`/enquire?course=${c.slug}`}>{c.cta_label} <Icon name="arrow" size={18} /></Button6>
              <Button6 variant="glass" size="lg" href={waLink(`Hi, I want to know about the ${c.name}`)} target="_blank" rel="noopener noreferrer"><Icon name="whatsapp" size={18} /> Ask on WhatsApp</Button6>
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
            <div><dt><Icon name="clock" size={18} /> Timings</dt><dd>
              {parseTimings(c.timing).map((t, i) => (
                <span className="readouts__slot" key={i}>
                  <span className="readouts__time">{t.time}</span>
                  {t.days ? <span className="readouts__days">{t.kind ? `${t.kind} · ` : ''}{t.days}</span> : null}
                </span>
              ))}
            </dd></div>
            {c.level && <div><dt><Icon name="award" size={18} /> Level</dt><dd>{c.level}</dd></div>}
            <div><dt><Icon name="language" size={18} /> Languages</dt><dd>7 languages</dd></div>
          </dl>
        </div>
      </section>

      <CourseDetailsLayout key={c.slug} c={c} />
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
