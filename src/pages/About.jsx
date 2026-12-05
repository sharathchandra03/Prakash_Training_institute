import { Link } from 'react-router-dom';
import Icon from '../components/Icon';
import { FieldBoard } from '../components/Pcb';
import { CtaBand, PageHero } from '../components/Blocks';
import useSeo from '../hooks/useSeo';
import { JOURNEY, LANGUAGES, WHY } from '../data/site';
import { ABOUT, PHOTOS } from '../data/content';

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
        <ol className="container stagger">
          {[['The gap', ABOUT.gap, 'Problem'], ['The answer', ABOUT.answer, 'Solution'], ['The vision', ABOUT.vision, 'Future']].map(([k, text, tag], i) => (
            <li className={`stagger__item stagger__item--${i + 1}`} key={k} data-reveal>
              <span className="stagger__node" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
              <div className="stagger__card">
                <div className="stagger__top"><span className="stagger__k">{k}</span><span className="stagger__tag">{tag}</span></div>
                <p>{text}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="container">
          <blockquote className="pull" data-reveal>
            As Prakash often says, “{ABOUT.quote}”
            <cite>{ABOUT.quoteAfter}</cite>
          </blockquote>
          <p className="prose prose--narrow center-block" data-reveal>{ABOUT.closing}</p>
          <p className="center"><Link className="btn btn--line" to="/dr-prakash-vishwakarma"><span>Read the founder's story <Icon name="arrow" size={16} /></span></Link></p>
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
        <FieldBoard />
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
          <img className="why-split__img" src={PHOTOS.aboutWhy} alt="" width="328" height="600" loading="lazy" data-reveal />
        </div>
      </section>
      <CtaBand />
    </>
  );
}
