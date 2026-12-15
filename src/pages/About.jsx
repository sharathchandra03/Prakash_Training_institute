import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon';
import Ambient from '../components/Ambient';
import { CtaBand, PageHero, WhySlides } from '../components/Blocks';
import useSeo from '../hooks/useSeo';
import { JOURNEY, LANGUAGES, WHY, WHY_SLIDES } from '../data/site';
import { ABOUT, PHOTOS } from '../data/content';
import { Button6 } from '../components/ui/button-6';

const STORY_MS = 7000;
/** "Our story" as a game-style pick screen: a menu on the left and a stack of cards that shuffles to the chosen one. */
function StoryStack({ items }) {
  const [i, setI] = useState(0);
  const [hold, setHold] = useState(false);
  const [reduced, setReduced] = useState(false);
  const n = items.length;
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const on = (e) => setReduced(e.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  useEffect(() => {
    if (hold || reduced) return undefined;
    const t = setTimeout(() => setI((x) => (x + 1) % n), STORY_MS);
    return () => clearTimeout(t);
  }, [i, hold, reduced, n]);
  const onKey = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); setI((x) => (x + 1) % n); }
    if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); setI((x) => (x - 1 + n) % n); }
  };
  return (
    <div className="container pick" onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)} onFocus={() => setHold(true)} onBlur={() => setHold(false)}>
      <div className="pick__menu" role="tablist" aria-label="Our story" onKeyDown={onKey}>
        {items.map(([k, , tag], idx) => (
          <button key={k} type="button" role="tab" id={`pick-t${idx}`} aria-selected={idx === i} aria-controls={`pick-p${idx}`} tabIndex={idx === i ? 0 : -1}
            className={`pick__opt pick__opt--${idx + 1}${idx === i ? ' is-on' : ''}`} onClick={() => setI(idx)}>
            <span className="pick__arrow" aria-hidden="true">▶</span>
            <span className="pick__num" aria-hidden="true">{String(idx + 1).padStart(2, '0')}</span>
            <span className="pick__txt"><strong>{k}</strong><small>{tag}</small></span>
            {idx === i && !reduced && <span key={`${i}${hold}`} className="pick__bar" style={{ animationDuration: `${STORY_MS}ms`, animationPlayState: hold ? 'paused' : 'running' }} aria-hidden="true" />}
          </button>
        ))}
      </div>
      <div className="pick__deck" data-reveal>
        {items.map(([k, text, tag], idx) => {
          const off = (idx - i + n) % n;
          return (
            <article key={k} id={`pick-p${idx}`} role="tabpanel" aria-labelledby={`pick-t${idx}`} aria-hidden={off !== 0}
              className={`pick__card pick__card--${idx + 1} pick__card--o${off}`}>
              <span className="pick__ghost" aria-hidden="true">{String(idx + 1).padStart(2, '0')}</span>
              <div className="stagger__top"><span className="stagger__k">{k}</span><span className="stagger__tag">{tag}</span></div>
              <p>{text}</p>
            </article>
          );
        })}
      </div>
    </div>
  );
}
export default function About() {
  useSeo({ path: 'about-us' });
  return (
    <>
      <PageHero title={ABOUT.title} lead={ABOUT.lead} ghost="SINCE 2000" variant={1} />

      <section className="sec">
        <div className="container split">
          <div data-reveal>
            <p className="eyebrow">{ABOUT.storyEyebrow}</p>
            <h2>{ABOUT.storyTitle}</h2>
            {ABOUT.story.map((p) => <p key={p.slice(0, 20)}>{p}</p>)}
            <ul className="lang-chips" aria-label="Languages of instruction">{LANGUAGES.map((l) => <li key={l}>{l}</li>)}</ul>
          </div>
          <figure className="framed framed--tilt" data-reveal>
            <img src={PHOTOS.aboutStory} alt="Prakash Vishwakarma" width="560" height="560" loading="lazy" />
          </figure>
        </div>
      </section>

      <section className="sec sec--tint">
        <div className="container split split--rev">
          <figure className="framed" data-reveal>
            <img src={PHOTOS.aboutFounder} alt="Mr. Prakash Vishwakarma, founder" width="560" height="560" loading="lazy" />
          </figure>
          <div className="prose" data-reveal>
            <p className="eyebrow">The founder</p>
            <h2>Mr. Prakash Vishwakarma</h2>
            {ABOUT.founder.map((p) => <p key={p.slice(0, 20)}>{p}</p>)}
          </div>
        </div>
        <div className="container">
          <ol className="road road--wide">
            {JOURNEY.map((j, i) => (
              <li key={j.title} className="road__step" data-reveal style={{ '--d': `${i * 90}ms` }}>
                <span className="road__node" aria-hidden="true" />
                <span className="road__when">{j.year}</span><strong>{j.title}</strong><span>{j.text}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="sec">
        <div className="container">
          <header className="head head--center" data-reveal>
            <p className="eyebrow">Our story</p>
            <h2>Why we started, and where we are going</h2>
          </header>
        </div>
        <StoryStack items={[['The gap', ABOUT.gap, 'Problem'], ['The answer', ABOUT.answer, 'Solution'], ['The vision', ABOUT.vision, 'Future']]} />
        <div className="container">
          <section className="fq" data-reveal aria-label="A word from the founder">
            <div className="fq__stage" aria-hidden="true">
              <span className="fq__ring fq__ring--1" /><span className="fq__ring fq__ring--2" />
              <img src={PHOTOS.aboutSpot} alt="" width="328" height="506" loading="lazy" />
            </div>
            <div className="fq__copy">
              <p className="fq__eyebrow">Words from our founder</p>
              <blockquote className="fq__q">
                <span className="fq__mark" aria-hidden="true">“</span>
                <p aria-label={ABOUT.quote}>{ABOUT.quote.split(' ').map((w, i) => <span key={i} className="fq__w" style={{ '--w': i }} aria-hidden="true">{w} </span>)}</p>
              </blockquote>
              <p className="fq__by"><strong>Prakash Vishwakarma</strong><span>Founder &amp; CEO</span></p>
              <p className="fq__after">{ABOUT.quoteAfter}</p>
              <Button6 variant="saffron" size="lg" to="/dr-prakash-vishwakarma">Read the founder's story <Icon name="arrow" size={18} /></Button6>
            </div>
          </section>
          <p className="prose prose--narrow center-block" data-reveal>{ABOUT.closing}</p>
        </div>
      </section>

      <section className="motto">
        <div className="motto__bg" style={{ backgroundImage: `url(${PHOTOS.aboutBanner})` }} aria-hidden="true" />
        <div className="container center" data-reveal>
          <p className="eyebrow eyebrow--light">Our Moto</p>
          <h2>{ABOUT.motto}</h2>
        </div>
      </section>

      <section className="sec sec--navy board">
        <Ambient />
        <WhySlides images={WHY_SLIDES} />
        <div className="container why-split">
          <div>
            <header className="head head--light head--left" data-reveal>
              <p className="eyebrow eyebrow--light">Why Choose Us</p>
              <h2>{ABOUT.whyTitle}</h2>
              <p>{ABOUT.whyLead}</p>
            </header>
            <div className="comps comps--2">
              {WHY.map((w, i) => (
                <div className="comp spot" key={w.title} data-reveal style={{ '--d': `${i * 90}ms` }}>
                  <span className="comp__code">{w.code}</span>
                  <img src={w.img} alt="" width="64" height="64" loading="lazy" />
                  <h3>{w.title}</h3><p>{w.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
      <CtaBand stars />
    </>
  );
}
