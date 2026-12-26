import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from './Icon';
import HeroBackdrop from './HeroBackdrop';
import Ambient from './Ambient';
import CallButton from './ui/cue-glossy-slider-call-button';
import FallingStars from './FallingStars';
import { FAQS, SITE, waLink } from '../data/site';
import { COURSE_PAGE, HOME } from '../data/content';
import { Button6 } from './ui/button-6';

/** Inner-page banner with the soft ambient light and a ghost word that fits inside the banner. */
export function PageHero({ title, lead, crumbs = [], ghost = '', variant = 1, stars = false }) {
  return (
    <section className={`phero phero--v${variant}`}>
      {stars ? <FallingStars seed={variant} /> : <Ambient />}
      <HeroBackdrop />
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

/** Full-height photo slideshow for the right half of a dark section; its left edge fades into the background. */
export function WhySlides({ images: list }) {
  const images = (list || []).filter((x) => typeof x === 'string' && x.trim() !== '');
  const [i, setI] = useState(0);
  const [reduced, setReduced] = useState(false);
  const n = images.length;
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const on = (e) => setReduced(e.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  useEffect(() => {
    if (n < 2 || reduced) return undefined;
    const t = setTimeout(() => setI((x) => (x + 1) % n), 5500);
    return () => clearTimeout(t);
  }, [i, n, reduced]);
  if (!n) return null;
  return (
    <>
      <div className="why-slides" aria-hidden="true">
        {images.map((src, k) => <img key={src} className={k === i ? 'is-on' : ''} src={src} alt="" loading={k === 0 ? 'eager' : 'lazy'} />)}
      </div>
      {n > 1 && (
        <div className="why-dots" role="group" aria-label="Choose a photo">
          {images.map((src, k) => <button key={src} type="button" className={k === i ? 'is-on' : ''} aria-label={`Photo ${k + 1}`} onClick={() => setI(k)} />)}
        </div>
      )}
    </>
  );
}

export function CtaBand({ eyebrow, title, text, actions, stars = false }) {
  return (
    <section className="cta">
      {stars ? <FallingStars seed={7} /> : <Ambient />}
      <div className="container cta__in" data-reveal>
        <p className="eyebrow">{eyebrow ?? HOME.ctaBrand}</p>
        <h2>{title ?? HOME.ctaTitle}</h2>
        <p className="cta__lead">{text ?? HOME.ctaText}</p>
        {!actions && (
          <div className="cta__phones">
            {SITE.phones.map((p) => <CallButton key={p.tel} size="lg" href={`tel:${p.tel}`} label={p.label} ariaLabel={`Call ${p.label}`} />)}
          </div>
        )}
        <div className="cta__act">
          {actions ?? (
            <>
              <Button6 variant="saffron" size="lg" to="/enquire">Enroll now <Icon name="arrow" size={18} /></Button6>
              <Button6 variant="glass" size="lg" href={waLink()} target="_blank" rel="noopener noreferrer"><Icon name="whatsapp" size={20} /> WhatsApp us</Button6>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

export function FaqList({ items = FAQS }) {
  const [open, setOpen] = useState(0);
  return (
    <div className="faqx" role="list" data-reveal>
      {items.map(([q, a], i) => {
        const on = open === i;
        return (
          <div className={`faqx__item${on ? ' is-open' : ''}`} key={q} role="listitem">
            <h3 className="faqx__q">
              <button type="button" aria-expanded={on} aria-controls={`faqx-a-${i}`} id={`faqx-q-${i}`} onClick={() => setOpen(on ? -1 : i)}>
                <span className="faqx__n">{String(i + 1).padStart(2, '0')}</span>
                <span className="faqx__t">{q}</span>
                <span className="faqx__i" aria-hidden="true"><i /><i /></span>
              </button>
            </h3>
            <div className="faqx__a" id={`faqx-a-${i}`} role="region" aria-labelledby={`faqx-q-${i}`}>
              <div><p>{a}</p></div>
            </div>
          </div>
        );
      })}
    </div>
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
        {Array.from({ length: Math.ceil(images.length / 10) }, (_, b) => {
          const part = images.slice(b * 10, b * 10 + 10);
          return (
            <div key={b} className={`gallery__block${part.length < 10 ? ' gallery__block--part' : ''}`}>
              {part.map((src, j) => (
                <button type="button" key={src} className="gallery__item" onClick={() => setIdx(b * 10 + j)} aria-label={`Open photo ${b * 10 + j + 1}`} style={{ '--bg': `url(${src})` }} data-reveal>
                  <img onLoad={(e) => { const im = e.currentTarget; if (im.naturalHeight > im.naturalWidth) im.parentElement.setAttribute('data-portrait', ''); }} src={src} alt={`Prakash Training Institute training center photo ${b * 10 + j + 1}`} width="400" height="300" loading="lazy" />
                </button>
              ))}
            </div>
          );
        })}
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
