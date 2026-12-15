import { useEffect, useRef, useState } from 'react';
import CallButton from './ui/cue-glossy-slider-call-button';
import { Link, NavLink, useLocation } from 'react-router-dom';
import Icon from './Icon';
import LanguagePicker from './LanguagePicker';
import TopbarStream from './TopbarStream';
import { useContactEmail } from '../lib/data';
import { MENU, OPTIONS, SITE } from '../data/site';
import { Button6 } from './ui/button-6';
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
  // Open menu: Escape and outside tap close it, the page behind stops scrolling, focus moves in and returns to the button.
  const hdrRef = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const root = document.documentElement;
    const toggle = hdrRef.current?.querySelector('.nav-toggle');
    root.classList.add('nav-open');
    hdrRef.current?.querySelector('.nav a')?.focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key === 'Escape') { setOpen(false); toggle?.focus(); return; }
      if (e.key !== 'Tab') return;
      const items = [...hdrRef.current.querySelectorAll('.nav a, .nav button, .nav select, .nav-toggle, .hdr__call, .hdr__cta')].filter((el) => el.offsetParent !== null);
      if (!items.length) return;
      const first = items[0]; const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    const onDown = (e) => { if (hdrRef.current && !hdrRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      root.classList.remove('nav-open');
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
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
    <header ref={hdrRef} className={`hdr${scrolled ? ' is-scrolled' : ''}${open ? ' is-open' : ''}`}>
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
          <TopbarStream />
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
              <CallButton href={`tel:${p1.tel}`} label={p1.label} ariaLabel={`Call ${p1.label}`} />
              <Button6 variant="saffron" to="/enquire">Enroll now</Button6>
              <LanguagePicker />
            </div>
          )}
        </nav>
        <div className="hdr__act">
          {narrow && <a className="hdr__call" href={`tel:${p1.tel}`} aria-label={`Call ${p1.label}`}><Icon name="phone" size={20} /></a>}
          <Button6 variant="saffron" className="hdr__cta" to="/enquire">Enroll now</Button6>
          <button className="nav-toggle" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="nav" onClick={() => setOpen((o) => !o)}>
            <Icon name={open ? 'close' : 'menu'} size={26} />
          </button>
        </div>
      </div>
    </header>
  );
}
