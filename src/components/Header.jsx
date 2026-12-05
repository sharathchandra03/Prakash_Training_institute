import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import Icon from './Icon';
import LanguagePicker from './LanguagePicker';
import { useContactEmail } from '../lib/data';
import { MENU, OPTIONS, SITE } from '../data/site';
/** True while the screen is narrower than the query (used to place the language picker once). */
function useNarrow(query = '(max-width: 1100px)') {
  const [m, setM] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setM(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return m;
}
export default function Header() {
  const email = useContactEmail();
  const narrow = useNarrow();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => { if (!narrow) setOpen(false); }, [narrow]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);
  const [p1, p2] = SITE.phones;
  const note = OPTIONS.announcement;
  const showNote = note.show && note.text.trim() !== '';
  useEffect(() => {
    document.documentElement.classList.toggle('has-notice', showNote);
    return () => document.documentElement.classList.remove('has-notice');
  }, [showNote]);
  const social = Object.entries(SITE.social).filter(([, href]) => href && href.trim());
  return (
    <header className={`hdr${scrolled ? ' is-scrolled' : ''}${open ? ' is-open' : ''}`}>
      {showNote && (
        <div className="notice">
          <div className="container notice__in">
            <span>{note.text}</span>
            {note.link && (/^https?:\/\//.test(note.link)
              ? <a href={note.link} target="_blank" rel="noopener noreferrer">{note.linkLabel || 'Learn more'} →</a>
              : <Link to={note.link}>{note.linkLabel || 'Learn more'} →</Link>)}
          </div>
        </div>
      )}
      {/* Top strip: contact details, language and social links. It folds away once the page is scrolled. */}
      {!narrow && OPTIONS.showTopBar && (
        <div className="topbar">
          <div className="container topbar__in">
            <div className="topbar__l">
              <span className="topbar__item"><Icon name="pin" size={14} /> {SITE.shortAddress}</span>
              {p1 && <a className="topbar__item" href={`tel:${p1.tel}`}><Icon name="phone" size={14} /> {p1.label}</a>}
              {p2 && <a className="topbar__item" href={`tel:${p2.tel}`}>{p2.label}</a>}
              <a className="topbar__item" href={`mailto:${email}`}><Icon name="mail" size={14} /> {email}</a>
            </div>
            <div className="topbar__r">
              <LanguagePicker />
              <span className="topbar__sep" aria-hidden="true" />
              {social.map(([name, href]) => (
                <a key={name} className="topbar__soc" href={href} target="_blank" rel="noopener noreferrer" aria-label={name[0].toUpperCase() + name.slice(1)}><Icon name={name} size={15} /></a>
              ))}
            </div>
          </div>
        </div>
      )}
      <div className="container hdr__in">
        <Link className="brand" to="/" aria-label={`${SITE.shortName} home`}>
          <img src={OPTIONS.logo} alt={SITE.shortName} width="184" height="46" />
        </Link>
        <nav className="nav" id="nav" aria-label="Main">
          {MENU.filter((m) => m.show !== false).map((m) => (
            <NavLink key={m.to} to={m.to} end={m.to === '/'} className={({ isActive }) => (isActive ? 'is-active' : undefined)}>{m.label}</NavLink>
          ))}
          {narrow && (
            <div className="nav__more">
              <a className="btn btn--glass" href={`tel:${p1.tel}`}><span><Icon name="phone" size={16} /> {p1.label}</span></a>
              <Link className="btn btn--saffron" to="/enquire"><span>Enrol now</span></Link>
              <LanguagePicker />
            </div>
          )}
        </nav>
        <div className="hdr__act">
          {narrow && <a className="hdr__call" href={`tel:${p1.tel}`} aria-label={`Call ${p1.label}`}><Icon name="phone" size={20} /></a>}
          <Link className="btn btn--saffron hdr__cta" to="/enquire"><span>Enrol now</span></Link>
          <button className="nav-toggle" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="nav" onClick={() => setOpen((o) => !o)}>
            <Icon name={open ? 'close' : 'menu'} size={26} />
          </button>
        </div>
      </div>
    </header>
  );
}
