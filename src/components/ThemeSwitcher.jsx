import { useEffect, useRef, useState } from 'react';
import { THEMES } from '../data/themes';

const KEY = 'pti-theme';

/* NOT CURRENTLY SHOWN on the site. To bring the button back: in src/App.jsx add
     import ThemeSwitcher from './components/ThemeSwitcher';  and  <ThemeSwitcher />  just after <Footer />.
   (To also restore the saved choice before first paint, add to <head> in index.html:
     <script>try{var t=localStorage.getItem("pti-theme");if(t&&/^[a-z-]{3,30}$/.test(t))document.documentElement.setAttribute("data-theme",t)}catch(e){}</script> ) */
/** Floating "Theme" button (bottom-left) with a list of colour themes. The choice is remembered in the browser. */
export default function ThemeSwitcher() {
  const [id, setId] = useState(() => document.documentElement.dataset.theme || THEMES[0].id);
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    document.documentElement.dataset.theme = id;
    try { localStorage.setItem(KEY, id); } catch { /* private mode */ }
    const t = getComputedStyle(document.documentElement).getPropertyValue('--meta-theme-color').trim();
    if (t) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t);
  }, [id]);
  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc); };
  }, [open]);
  const cur = THEMES.find((t) => t.id === id) || THEMES[0];
  return (
    <div className="theme-fab" ref={box}>
      {open && (
        <ul className="theme-fab__list" role="listbox" aria-label="Colour theme">
          {THEMES.map((t) => (
            <li key={t.id} role="option" aria-selected={t.id === id}>
              <button type="button" className={t.id === id ? 'is-on' : ''} onClick={() => { setId(t.id); setOpen(false); }}>
                <span className="theme-fab__sw" aria-hidden="true"><i style={{ background: t.sw[0] }} /><i style={{ background: t.sw[1] }} /></span>
                <span className="theme-fab__txt"><strong>{t.label}</strong><small>{t.note}</small></span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <button type="button" className="theme-fab__btn" onClick={() => setOpen((o) => !o)} aria-haspopup="listbox" aria-expanded={open} title={`Theme: ${cur.label}`}>
        <span className="theme-fab__sw" aria-hidden="true"><i style={{ background: cur.sw[0] }} /><i style={{ background: cur.sw[1] }} /></span>
        <span>Theme</span>
      </button>
    </div>
  );
}
