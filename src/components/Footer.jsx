import { Link } from 'react-router-dom';
import Icon from './Icon';
import { OPTIONS, SITE, waLink } from '../data/site';
import { useContactEmail, useData } from '../lib/data';
import { CONTACT } from '../data/content';

/** Three slow tricolour waves (saffron, blue, green) that drift along the bottom of the footer. */
const WAVE = 'M0 90' + ' Q180 10 360 90 T720 90'.repeat(1) + ' T1080 90 T1440 90 T1800 90 T2160 90 T2520 90 T2880 90 V200 H0 Z';
function FooterWaves() {
  return (
    <div className="ftr__waves" aria-hidden="true">
      {['saf', 'blu', 'grn'].map((c) => (
        <svg key={c} className={`ftr__wave ftr__wave--${c}`} width="2880" height="200" viewBox="0 0 2880 200" preserveAspectRatio="none" focusable="false"><path d={WAVE} /></svg>
      ))}
    </div>
  );
}
export default function Footer() {
  const { courses } = useData();
  const email = useContactEmail();
  return (
    <>
      <footer className="ftr">
        <FooterWaves />
        <div className="container ftr__grid">
          <div className="ftr__about">
            <img className="ftr__logo" src={OPTIONS.logo} alt={SITE.shortName} width="240" height="60" loading="lazy" />
            <p>{CONTACT.footerAbout}</p>
            <p className="ftr__tag">{SITE.tagline}</p>
            <div className="social">
              {Object.entries(SITE.social).filter(([, href]) => href && href.trim()).map(([name, href]) => (
                <a key={name} href={href} target="_blank" rel="noopener noreferrer" aria-label={name[0].toUpperCase() + name.slice(1)}><Icon name={name} /></a>
              ))}
            </div>
          </div>
          <div>
            <h3>Courses</h3>
            <ul>{courses.map((c) => <li key={c.slug}><Link to={`/courses/${c.slug}`}>{c.name}</Link></li>)}</ul>
          </div>
          <div>
            <h3>Company</h3>
            <ul>
              <li><Link to="/about-us">About us</Link></li>
              <li><Link to="/dr-prakash-vishwakarma">Dr. Prakash Vishwakarma</Link></li>
              <li><Link to="/gallery">Gallery</Link></li>
              <li><Link to="/blog">Blog</Link></li>
              <li><Link to="/enquire">Enroll now</Link></li>
            </ul>
          </div>
          <div>
            <h3>Visit us</h3>
            <address>{SITE.address}</address>
            <p>
              {SITE.phones.map((p) => <span key={p.tel}><a href={`tel:${p.tel}`}>{p.label}</a><br /></span>)}
              <a href={`mailto:${email}`}>{email}</a><br />
              <a href={SITE.mapLink} target="_blank" rel="noopener noreferrer">Location on Map</a>
            </p>
          </div>
        </div>
        <div className="ftr__word" aria-hidden="true">{Array.from(SITE.footerWord).map((ch, i) => <span key={i}>{ch}</span>)}</div>
        <div className="container ftr__bar">
          <span>© {new Date().getFullYear()} {SITE.name}. All rights reserved.</span>
          <span>
            <Link to="/terms-conditions">Terms &amp; Conditions</Link>
            <Link to="/privacy-policy">Privacy Policy</Link>
            <Link to="/cookie-policy">Cookie Policy</Link>
          </span>
        </div>
      </footer>
      {OPTIONS.whatsapp.show && <a className="wa-float" href={waLink()} target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp"><Icon name="whatsapp" size={28} /></a>}
    </>
  );
}
