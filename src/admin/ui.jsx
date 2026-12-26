import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';

export const BOOKING_STATUS = { 0: 'Waiting for confirmation', 1: 'Confirmed', 2: 'Completed', 3: 'Cancelled' };
export const fmt = (d) => (d ? new Date(String(d).replace(' ', 'T')).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');
export const fmtDay = (d) => (d ? new Date(String(d).replace(' ', 'T')).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
export const rs = (n) => (n === null || n === undefined || n === '' ? '—' : '₹' + Number(n).toLocaleString('en-IN'));

/** Loads data from the API and exposes loading/error state plus a reload function. */
export function useApi(path, deps = []) {
  const [state, setState] = useState({ data: null, error: '', loading: true });
  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: '' }));
    try { setState({ data: await api(path), error: '', loading: false }); } catch (e) { setState({ data: null, error: e.message, loading: false }); }
  }, [path]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [load, ...deps]); // eslint-disable-line react-hooks/exhaustive-deps
  return { ...state, reload: load };
}

export function Field({ label, error, hint, children, wide }) {
  return (
    <label className={`af${wide ? ' af--wide' : ''}${error ? ' af--err' : ''}`}>
      <span className="af__label">{label}</span>
      {children}
      {hint && !error && <span className="af__hint">{hint}</span>}
      {error && <span className="af__error">{error}</span>}
    </label>
  );
}

export function Notice({ msg }) {
  if (!msg?.text) return null;
  return <div className={`an an--${msg.type || 'ok'}`} role="status">{msg.text}</div>;
}

export function Pager({ page, per, total, onPage }) {
  const pages = Math.max(1, Math.ceil(total / per));
  if (pages <= 1) return <p className="muted small">{total} item{total === 1 ? '' : 's'}</p>;
  return (
    <div className="pager">
      <span className="muted small">{total} items · page {page} of {pages}</span>
      <button className="abtn abtn--ghost" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
      <button className="abtn abtn--ghost" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</button>
    </div>
  );
}

export function Pill({ status, map = BOOKING_STATUS }) {
  const cls = { 0: 'pending', 1: 'ok', 2: 'done', 3: 'off' }[status] || 'pending';
  return <span className={`pill pill--${cls}`}>{map[status] ?? status}</span>;
}

/**
 * Very small rich-text editor for course descriptions and policy pages.
 * Produces plain, clean HTML (the server cleans it again before saving).
 */
export function RichText({ value, onChange, minHeight = 260 }) {
  const ref = useRef(null);
  const initial = useRef(value);
  useEffect(() => {
    if (ref.current && ref.current.innerHTML !== value && document.activeElement !== ref.current) ref.current.innerHTML = value || '';
  }, [value]);
  const cmd = (c, arg) => {
    ref.current.focus();
    document.execCommand(c, false, arg);
    onChange(ref.current.innerHTML);
  };
  const link = () => {
    const url = window.prompt('Link address (https://...)');
    if (url && /^(https?:\/\/|mailto:|tel:|\/)/.test(url)) cmd('createLink', url);
  };
  return (
    <div className="rte">
      <div className="rte__bar" role="toolbar" aria-label="Formatting">
        <button type="button" onClick={() => cmd('formatBlock', 'h2')} title="Heading">H</button>
        <button type="button" onClick={() => cmd('formatBlock', 'h3')} title="Sub-heading">h</button>
        <button type="button" onClick={() => cmd('formatBlock', 'p')} title="Paragraph">¶</button>
        <button type="button" onClick={() => cmd('bold')} title="Bold"><b>B</b></button>
        <button type="button" onClick={() => cmd('italic')} title="Italic"><i>I</i></button>
        <button type="button" onClick={() => cmd('insertUnorderedList')} title="Bullet list">• List</button>
        <button type="button" onClick={() => cmd('insertOrderedList')} title="Numbered list">1. List</button>
        <button type="button" onClick={link} title="Link">Link</button>
        <button type="button" onClick={() => cmd('removeFormat')} title="Clear formatting">Clear</button>
      </div>
      <div ref={ref} className="rte__area prose" contentEditable suppressContentEditableWarning style={{ minHeight }}
        onInput={(e) => onChange(e.currentTarget.innerHTML)}
        onPaste={(e) => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); }}
        dangerouslySetInnerHTML={{ __html: initial.current || '' }} />
    </div>
  );
}

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
/** Checks a chosen picture before upload. Returns an error text, or '' when the file is fine. */
export function imageProblem(file, maxMb) {
  if (!file) return '';
  if (!IMAGE_TYPES.includes(file.type)) return 'Use a JPG, PNG or WEBP picture.';
  if (file.size > maxMb * 1048576) return `This picture is ${(file.size / 1048576).toFixed(1)} MB. The limit is ${maxMb} MB. Resize it and try again.`;
  return '';
}
export function ImagePick({ label, current, onFile, error, hint, maxMb = 5 }) {
  const [preview, setPreview] = useState('');
  const [local, setLocal] = useState('');
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);
  return (
    <Field label={label} error={error || local} hint={`${hint ? hint + ' ' : ''}JPG, PNG or WEBP, up to ${maxMb} MB.`}>
      <div className="imgpick">
        {(preview || current) && <img src={preview || current} alt="" />}
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => {
          const f = e.target.files[0] || null;
          const bad = imageProblem(f, maxMb);
          setLocal(bad);
          if (bad) { e.target.value = ''; onFile(null); setPreview(''); return; }
          onFile(f);
          setPreview(f ? URL.createObjectURL(f) : '');
        }} />
      </div>
    </Field>
  );
}
