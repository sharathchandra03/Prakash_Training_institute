import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import { Notice, imageProblem, useApi } from './ui';
const kb = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
/** Uploads one or more pictures to the media library. Calls onDone(items) with what was saved. */
export function UploadButton({ onDone, label = 'Upload pictures', multiple = true, className = 'abtn abtn--primary' }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const pick = async (e) => {
    const files = [...e.target.files];
    e.target.value = '';
    if (!files.length) return;
    setBusy(true); setMsg(null);
    const done = [];
    for (const file of files) {
      const bad = imageProblem(file, 15);
      if (bad) { setMsg({ type: 'err', text: `${file.name}: ${bad}` }); continue; }
      try { done.push((await api('/admin/media', { method: 'POST', form: { file } })).item); } catch (x) { setMsg({ type: 'err', text: `${file.name}: ${x.message}` }); }
    }
    setBusy(false);
    if (done.length) onDone(done);
  };
  return (
    <>
      <button type="button" className={className} disabled={busy} onClick={() => input.current.click()}>{busy ? 'Uploading…' : label}</button>
      <input ref={input} type="file" hidden multiple={multiple} accept="image/jpeg,image/png,image/webp" onChange={pick} />
      {msg && <div style={{ flexBasis: '100%' }}><Notice msg={msg} /></div>}
    </>
  );
}
/** Pop-up that shows the media library. onPick(url, item) is called when a picture is chosen. */
export function MediaModal({ onPick, onClose }) {
  const { data, error, reload } = useApi('/admin/media');
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label="Choose a picture" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal__box">
        <div className="ahead">
          <h2>Choose a picture</h2>
          <div className="arow-btns" style={{ margin: 0 }}>
            <UploadButton onDone={(items) => { reload(); if (items.length === 1) onPick(items[0].url, items[0]); }} label="Upload new picture" />
            <button type="button" className="abtn abtn--ghost" onClick={onClose}>Close</button>
          </div>
        </div>
        {error && <div className="an an--err">{error}</div>}
        {data && data.items.length === 0 && <p className="muted">No pictures yet. Upload one to start.</p>}
        <div className="mgrid">
          {data?.items.map((m) => (
            <button type="button" key={m.id} className="mitem" onClick={() => onPick(m.url, m)} title={m.title}>
              <img src={m.url} alt="" loading="lazy" />
              <span>{m.title || 'Picture'}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
/** A picture field: shows the current picture and lets the owner pick or upload another. */
export function ImageField({ label, value, onChange, hint, compact }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`imgfield${compact ? ' imgfield--compact' : ''}`}>
      {label && <span className="af__label">{label}</span>}
      <div className="imgfield__row">
        <div className="imgfield__thumb">{value ? <img src={value} alt="" /> : <span className="muted small">No picture</span>}</div>
        <div className="arow-btns" style={{ margin: 0 }}>
          <button type="button" className="abtn abtn--sm" onClick={() => setOpen(true)}>{value ? 'Change picture' : 'Choose picture'}</button>
          {value && onChange && !compact && <button type="button" className="abtn abtn--sm abtn--ghost" onClick={() => onChange('')}>Remove</button>}
        </div>
      </div>
      {hint && <span className="af__hint">{hint}</span>}
      {open && <MediaModal onClose={() => setOpen(false)} onPick={(url) => { onChange(url); setOpen(false); }} />}
    </div>
  );
}
export function Media() {
  const { data, error, reload } = useApi('/admin/media');
  const [msg, setMsg] = useState(null);
  const remove = async (m) => {
    const used = m.used_in || [];
    const ask = used.length
      ? `This picture is used in:\n\n• ${used.slice(0, 8).join('\n• ')}${used.length > 8 ? `\n• and ${used.length - 8} more` : ''}\n\nIf you delete it, it will show as a broken picture there. Delete anyway?`
      : 'Delete this picture? It is not used anywhere on the website.';
    if (!window.confirm(ask)) return;
    try { await api(`/admin/media/${m.id}`, { method: 'DELETE' }); reload(); } catch (x) { setMsg({ type: 'err', text: x.message }); }
  };
  const copy = async (m) => {
    try { await navigator.clipboard.writeText(`${window.location.origin}${m.url}`); setMsg({ type: 'ok', text: 'Picture address copied.' }); } catch { setMsg({ type: 'err', text: 'Could not copy.' }); }
  };
  const rename = async (m) => {
    const title = window.prompt('Picture name', m.title);
    if (title === null) return;
    try { await api(`/admin/media/${m.id}`, { method: 'POST', body: { title } }); reload(); } catch (x) { setMsg({ type: 'err', text: x.message }); }
  };
  return (
    <>
      <div className="ahead"><h1>Pictures</h1><div className="arow-btns" style={{ margin: 0 }}><UploadButton onDone={() => reload()} /></div></div>
      <p className="muted">Upload JPG, PNG or WEBP pictures here, up to 15 MB each. Large photos from a phone are resized automatically so the website stays fast. Pick them later in any picture field or inside a blog article. The note under each picture shows whether the website uses it.</p>
      <Notice msg={msg} />
      {error && <div className="an an--err">{error}</div>}
      {data && data.items.length === 0 && <p className="muted">No pictures uploaded yet.</p>}
      <div className="mgrid mgrid--lib">
        {data?.items.map((m) => (
          <figure key={m.id} className="acard mcard">
            <img src={m.url} alt="" loading="lazy" />
            <figcaption>
              <strong>{m.title || 'Picture'}</strong>
              <span className="muted small">{m.width}×{m.height} · {kb(m.bytes)}</span>
              <span className={`small ${m.used_in?.length ? '' : 'muted'}`}>{m.used_in?.length ? `Used in ${m.used_in.length} place${m.used_in.length === 1 ? '' : 's'}` : 'Not used yet'}</span>
              <span className="arow-btns" style={{ margin: 0 }}>
                <button type="button" className="abtn abtn--sm abtn--ghost" onClick={() => rename(m)}>Rename</button>
                <button type="button" className="abtn abtn--sm abtn--ghost" onClick={() => copy(m)}>Copy link</button>
                <button type="button" className="abtn abtn--sm abtn--danger" onClick={() => remove(m)}>Delete</button>
              </span>
            </figcaption>
          </figure>
        ))}
      </div>
    </>
  );
}
