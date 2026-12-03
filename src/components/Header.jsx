import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import Icon from './Icon';
import LanguagePicker from './LanguagePicker';
import { useData } from '../lib/data';
import { NAV, SITE } from '../data/site';

export default function Header() {
  const { student } = useData();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <header className={`hdr${scrolled ? ' is-scrolled' : ''}${open ? ' is-open' : ''}`}>
      <div className="container hdr__in">
        <Link className="brand" to="/" aria-label={`${SITE.shortName} home`}>
          <img src="/static/brand/logo.png" alt={SITE.shortName} width="184" height="46" />
        </Link>
        <nav className="nav" id="nav" aria-label="Main">
          {NAV.map(([label, to]) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => (isActive ? 'is-active' : undefined)}>{label}</NavLink>
          ))}
          <LanguagePicker />
          <a className="nav__tel" href={`tel:${SITE.phones[0].tel}`}><Icon name="phone" size={16} /> {SITE.phones[0].label}</a>
          {student
            ? <Link className="nav__acct" to="/mycourses"><Icon name="users" size={16} /> My Courses</Link>
            : <Link className="nav__acct" to="/login"><Icon name="users" size={16} /> Student Login</Link>}
          <Link className="btn btn--saffron nav__cta" to="/enquire"><span>Enrol now</span></Link>
        </nav>
        <button className="nav-toggle" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="nav" onClick={() => setOpen((o) => !o)}>
          <Icon name={open ? 'close' : 'menu'} size={26} />
        </button>
      </div>
    </header>
  );
}
