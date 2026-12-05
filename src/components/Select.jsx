import { useEffect, useId, useRef, useState } from 'react';
import Icon from './Icon';
/**
 * Website-styled drop-down that replaces the browser's own <select> menu.
 * Calls onChange with an event-like object ({ target: { name, value } }) so it works with the existing forms.
 * options: [{ value, label }]
 */
export default function Select({ id, name, value, onChange, options, placeholder = 'Select', error, required, describedBy }) {
  const uid = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [up, setUp] = useState(false);
  const root = useRef(null);
  const btn = useRef(null);
  const list = useRef(null);
  const current = options.findIndex((o) => o.value === value);
  const shown = current >= 0 ? options[current].label : '';
  const choose = (i) => {
    onChange({ target: { name, value: options[i].value, type: 'select-one' } });
    setOpen(false);
    btn.current?.focus();
  };
  const show = () => {
    const r = btn.current.getBoundingClientRect();
    setUp(window.innerHeight - r.bottom < 280 && r.top > 280);
    setActive(current >= 0 ? current : 0);
    setOpen(true);
  };
  useEffect(() => {
    if (!open) return;
    const away = (e) => { if (!root.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', away);
    return () => document.removeEventListener('mousedown', away);
  }, [open]);
  useEffect(() => {
    if (open) list.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);
  const onKey = (e) => {
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); show(); }
      return;
    }
    if (e.key === 'Escape') { e.preventDefault(); setOpen(false); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(options.length - 1, a + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
    else if (e.key === 'Home') { e.preventDefault(); setActive(0); }
    else if (e.key === 'End') { e.preventDefault(); setActive(options.length - 1); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (active >= 0) choose(active); }
    else if (e.key === 'Tab') setOpen(false);
    else if (e.key.length === 1) {
      const i = options.findIndex((o) => o.label.toLowerCase().startsWith(e.key.toLowerCase()));
      if (i >= 0) setActive(i);
    }
  };
  return (
    <div className={`select${open ? ' is-open' : ''}${up ? ' is-up' : ''}`} ref={root}>
      <button type="button" id={id} name={name} ref={btn} className={`select__btn${shown ? '' : ' is-placeholder'}`}
        aria-haspopup="listbox" aria-expanded={open} aria-controls={`${uid}-list`} aria-invalid={!!error} aria-required={required || undefined}
        aria-describedby={describedBy} onClick={() => (open ? setOpen(false) : show())} onKeyDown={onKey}>
        <span>{shown || placeholder}</span>
        <Icon name="arrow" size={16} className="select__chev" />
      </button>
      {open && (
        <ul className="select__list" role="listbox" id={`${uid}-list`} ref={list} tabIndex={-1}>
          {options.map((o, i) => (
            <li key={o.value} role="option" aria-selected={i === current} className={`select__opt${i === active ? ' is-active' : ''}${i === current ? ' is-current' : ''}`}
              onMouseEnter={() => setActive(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => choose(i)}>
              <span>{o.label}</span>
              {i === current && <Icon name="check" size={16} />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
