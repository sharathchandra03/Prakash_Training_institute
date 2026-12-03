import { FieldBoard } from '../components/Pcb';
import { CtaBand, PageHero } from '../components/Blocks';
import useSeo from '../hooks/useSeo';
import { WHY } from '../data/site';
import { ABOUT, FOUNDER } from '../data/content';

export default function Founder() {
  useSeo({ path: 'dr-prakash-vishwakarma' });
  return (
    <>
      <PageHero title={FOUNDER.title} lead={FOUNDER.lead} crumbs={[['About Us', '/about-us']]} ghost="FOUNDER" variant={3} />

      <section className="sec">
        <div className="container split split--rev">
          <figure className="framed" data-reveal>
            <img src="/static/people/drimage.png" alt="Dr Prakash Vishwakarma" width="560" height="560" loading="lazy" />
          </figure>
          <div className="prose" data-reveal>
            <p className="eyebrow">About Us</p>
            <h2>{FOUNDER.title}</h2>
            {FOUNDER.part1.map((p) => <p key={p.slice(0, 24)}>{p}</p>)}
          </div>
        </div>
      </section>

      <section className="sec sec--tint">
        <div className="container founder-cols">
          {FOUNDER.part2.concat(FOUNDER.part3).map((p, i) => (
            <div className="fcol" key={p.slice(0, 24)} data-reveal>
              <span className="fcol__no">{String(i + 1).padStart(2, '0')}</span>
              {i === 2 && <h3>Prakash Cellular Service</h3>}
              <p>{p}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="motto">
        <div className="motto__bg" style={{ backgroundImage: 'url(/static/people/drimage1.png)' }} aria-hidden="true" />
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
              {WHY.map((w) => (
                <div className="comp spot" key={w.title} data-reveal>
                  <span className="comp__code">{w.code}</span>
                  <img src={w.img} alt="" width="64" height="64" loading="lazy" />
                  <h3>{w.title}</h3><p>{w.text}</p>
                </div>
              ))}
            </div>
          </div>
          <img className="why-split__img" src="/static/people/drimage2.png" alt="" width="328" height="600" loading="lazy" data-reveal />
        </div>
      </section>
      <CtaBand />
    </>
  );
}
