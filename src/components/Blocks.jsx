import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from './Icon';
import { FieldBoard, MiniBoard } from './Pcb';
import { FAQS, SITE, rupees, waLink } from '../data/site';
import { COURSE_PAGE, HOME } from '../data/content';

/** Inner-page banner with its own animated trace layout and a ghost word that fits inside the banner. */
export function PageHero({ title, lead, crumbs = [], ghost = '', variant = 1 }) {
  return (
    <section className={`phero phero--v${variant}`}>
      <MiniBoard variant={variant} />
      {ghost && <span className="phero__ghost" aria-hidden="true">{ghost}</span>}
      <div className="container phero__in">
        {crumbs.length > 0 && (
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            {crumbs.map(([l, h]) => <span key={h}><span className="crumbs__sep">/</span><Link to={h}>{l}</Link></span>)}
            <span className="crumbs__sep">/</span><span aria-current="page">{title}</span>
          </nav>
        )}
        <h1>{title}</h1>
        {lead && <p className="lead">{lead}</p>}
      </div>
    </section>
  );
}

export function TrainerCard({ t }) {
  const rows = [['Experience', t.experience], ['Students trained', t.trained], ['Education', t.education], ['Languages', t.languages]].filter(([, v]) => v);
  return (
    <article className="trainer spot" data-reveal>
      <div className="trainer__img">{t.img ? <img src={t.img} alt={t.name} width="400" height="323" loading="lazy" /> : <span className="trainer__initial">{t.name[0]}</span>}</div>
      <div className="trainer__body">
        <h3>{t.name} {t.expertise && <span>({t.expertise})</span>}</h3>
        {rows.length > 0 && <dl>{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
        {t.bio && <p className="trainer__bio">{t.bio}</p>}
      </div>
    </article>
  );
}

export function ReviewCard({ r }) {
  return (
    <figure className="review spot" data-reveal>
      <span className="stars" aria-label="5 out of 5 stars">{[0, 1, 2, 3, 4].map((i) => <Icon key={i} name="star" size={16} />)}</span>
      <blockquote>“{r.text}”</blockquote>
      <figcaption><img src="/static/people/google.png" alt="" width="72" height="24" loading="lazy" /> {r.source}</figcaption>
    </figure>
  );
}

export function EventPhoto({ p }) {
  return (
    <figure className="review review--photo" data-reveal>
      <div className="review__photo"><img src={p.src} alt={p.alt} width="660" height="440" loading="lazy" /></div>
      <figcaption>{p.alt}</figcaption>
    </figure>
  );
}

export function CtaBand() {
  return (
    <section className="cta">
      <FieldBoard />
      <div className="container cta__in" data-reveal>
        <p className="eyebrow">{HOME.ctaBrand}</p>
        <h2>{HOME.ctaTitle}</h2>
        <p className="cta__lead">{HOME.ctaText}</p>
        <div className="cta__phones">
          {SITE.phones.map((p) => <a key={p.tel} href={`tel:${p.tel}`}><Icon name="phone" size={22} /> {p.label}</a>)}
        </div>
        <div className="cta__act">
          <Link className="btn btn--saffron btn--lg" to="/enquire"><span>Enrol now <Icon name="arrow" size={18} /></span></Link>
          <a className="btn btn--glass btn--lg" href={waLink()} target="_blank" rel="noopener noreferrer"><span><Icon name="whatsapp" size={20} /> WhatsApp us</span></a>
        </div>
      </div>
    </section>
  );
}

export function FaqList({ items = FAQS }) {
  return items.map(([q, a], i) => (
    <details className="faq" key={q} data-reveal>
      <summary><span className="faq__n">{String(i + 1).padStart(2, '0')}</span><span>{q}</span></summary>
      <p>{a}</p>
    </details>
  ));
}

/** Course card used in the home bento grid and related lists. */
export function CourseCard({ c, n, big = false }) {
  return (
    <article className={`ccard spot${big ? ' ccard--big' : ''}`} data-reveal>
      <Link className="ccard__img" to={`/courses/${c.slug}`} tabIndex={-1} aria-hidden="true">
        <img src={c.image} alt="" width="800" height="450" loading="lazy" />
      </Link>
      <div className="ccard__body">
        <div className="ccard__top">
          <span className="ccard__no">{String(n).padStart(2, '0')}</span>
          {c.weekend && <span className="tag">Weekend batch</span>}
        </div>
        <h3><Link to={`/courses/${c.slug}`}>{c.name}</Link></h3>
        <p>{c.subtitle}</p>
        <ul className="ccard__meta">
          <li><Icon name="calendar" size={16} /> {COURSE_PAGE.allUpdated} | {c.duration}</li>
          <li><Icon name="clock" size={16} /> {c.timing}</li>
        </ul>
        <div className="ccard__foot">
          <span className="fee"><small>Token fee</small>{rupees(c.token_fee)}</span>
          <Link className="link-arrow" to={`/courses/${c.slug}`}>View course <Icon name="arrow" size={16} /></Link>
        </div>
      </div>
    </article>
  );
}

/** Horizontal course row with a numbered spec sheet, for the Courses page. */
export function CourseRow({ c, n }) {
  return (
    <article className="crow spot" data-reveal>
      <Link className="crow__img" to={`/courses/${c.slug}`} tabIndex={-1} aria-hidden="true">
        <img src={c.image} alt="" width="800" height="450" loading="lazy" />
      </Link>
      <div className="crow__body">
        <div className="ccard__top">
          <span className="ccard__no">{String(n).padStart(2, '0')}</span>
          {c.weekend && <span className="tag">Weekend batch</span>}
        </div>
        <h3><Link to={`/courses/${c.slug}`}>{c.name}</Link></h3>
        <p>{c.subtitle}</p>
        <dl className="spec">
          <div><dt>Duration</dt><dd>{c.duration}</dd></div>
          <div><dt>Timing</dt><dd>{c.timing}</dd></div>
          <div><dt>Token fee</dt><dd>{rupees(c.token_fee)}</dd></div>
        </dl>
        <div className="crow__act">
          <Link className="btn btn--blue btn--sm" to={`/courses/${c.slug}`}><span>View course <Icon name="arrow" size={16} /></span></Link>
          <Link className="btn btn--line btn--sm" to={`/enquire?course=${c.slug}`}><span>Enrol</span></Link>
        </div>
      </div>
    </article>
  );
}

/** Click-to-load YouTube preview: no third-party iframe or cookies until the visitor presses play. */
export function VideoPreview({ id, title = 'Course preview video' }) {
  const [play, setPlay] = useState(false);
  return (
    <div className="video">
      {play ? (
        <iframe src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`} title={title}
          allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
      ) : (
        <>
          <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" width="480" height="360" loading="lazy" />
          <button type="button" className="video__btn" onClick={() => setPlay(true)} aria-label={`Play ${title}`}><Icon name="play" size={34} /></button>
        </>
      )}
    </div>
  );
}

/** Image grid with a keyboard-accessible lightbox. */
export function Gallery({ images, className = '' }) {
  const [idx, setIdx] = useState(-1);
  const open = idx >= 0;
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setIdx(-1);
      if (e.key === 'ArrowRight') setIdx((i) => (i + 1) % images.length);
      if (e.key === 'ArrowLeft') setIdx((i) => (i - 1 + images.length) % images.length);
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, images.length]);
  return (
    <>
      <div className={`gallery ${className}`}>
        {images.map((src, i) => (
          <button type="button" key={src} className="gallery__item" onClick={() => setIdx(i)} aria-label={`Open photo ${i + 1}`} data-reveal>
            <img src={src} alt={`Prakash Cellular Service training center photo ${i + 1}`} width="400" height="300" loading="lazy" />
          </button>
        ))}
      </div>
      {open && (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label="Photo viewer" onClick={(e) => e.target === e.currentTarget && setIdx(-1)}>
          <button className="lb lb--close" onClick={() => setIdx(-1)} aria-label="Close" autoFocus><Icon name="close" size={22} /></button>
          <button className="lb lb--prev" onClick={() => setIdx((i) => (i - 1 + images.length) % images.length)} aria-label="Previous">‹</button>
          <img src={images[idx]} alt={`Photo ${idx + 1} of ${images.length}`} />
          <button className="lb lb--next" onClick={() => setIdx((i) => (i + 1) % images.length)} aria-label="Next">›</button>
          <span className="lb__count">{idx + 1} / {images.length}</span>
        </div>
      )}
    </>
  );
}
