import { Link } from 'react-router-dom';
import Icon from './Icon';
import { FieldBoard } from './Pcb';
import { OPTIONS, SITE, waLink } from '../data/site';
import { useContactEmail, useData } from '../lib/data';
import { CONTACT } from '../data/content';

export default function Footer() {
  const { courses } = useData();
  const email = useContactEmail();
  return (
    <>
      <footer className="ftr">
        <FieldBoard />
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
              <li><Link to="/contactus">Contact</Link></li>
              <li><Link to="/enquire">Enrol now</Link></li>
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
        <div className="ftr__word" aria-hidden="true">{SITE.footerWord}</div>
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
