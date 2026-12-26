import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../lib/api';
import { useData } from '../../lib/data';
import { currentContent } from '../../data/overrides';
import { ImageField } from '../media';
import { Notice } from '../ui';
/** Every part of the website text the owner can change. The editor form is built from the text itself. */
const SECTIONS = [
  { key: 'PHOTOS', title: 'Pictures on the pages', help: 'The pictures on the Home, About and Founder pages.' },
  { key: 'HOME', title: 'Home page text', help: 'Banner heading and owner name, section headings, "What gives us an edge", call-to-action.' },
  { key: 'ABOUT', title: 'About us page', help: 'Our story, the founder section, mission and values.' },
  { key: 'FOUNDER', title: 'Founder page', help: 'Text on the Dr Prakash Vishwakarma page.' },
  { key: 'JOURNEY', title: 'Founder journey (timeline)', help: 'The steps shown as a roadmap on the Home page.' },
  { key: 'FAQS', title: 'Frequently asked questions', help: 'Add, change or remove questions.' },
  { key: 'REVIEWS', title: 'Student reviews', help: 'Only add reviews that are real.' },
  { key: 'EVENT_PHOTOS', title: 'Event photos on the Home page', help: 'Photos shown next to the reviews.' },
  { key: 'HERO_SLIDES', title: 'Home banner photos (slideshow)', help: 'The photos that change every 3 seconds in the Home banner. Add, remove, reorder and change the title and line under each photo.' },
  { key: 'GALLERY', title: 'Gallery photos', help: 'The scrolling photos on the Home page and the Gallery page.' },
  { key: 'WHY_SLIDES', title: 'Why choose us: photo slideshow', help: 'The photos that slide on the right of the "Why choose us" section on the About and Founder pages. Upload new photos, remove or reorder them. Wide photos work best.' },
  { key: 'WHY', title: 'Why choose us (4 cards)', help: 'Title, text and icon picture of each card.', fixed: true },
  { key: 'INTERESTS', title: 'Area of interest cards', help: 'The four device cards on the Home page.', fixed: true },
  { key: 'LANGUAGES', title: 'Teaching languages', help: 'The list of languages. The number is shown on the Home page.' },
  { key: 'CONTACT', title: 'Contact page text', help: 'Heading and footer line.' },
  { key: 'COURSE_PAGE', title: 'Course page text', help: '"Last updated" date and labels.' },
];
/** Fields that exist in the built-in text but are not shown anywhere on the website. Hidden so editing them is never pointless. */
const UNUSED = {
  HOME: ['trainersTitle', 'trainersLead', 'faqTitle'], FOUNDER: ['title'], CONTACT: ['title'], COURSE_PAGE: ['allUpdated'], PHOTOS: ['homeAbout', 'homeCounsel'],
};
const visible = (key, obj) => (obj && !Array.isArray(obj) && UNUSED[key] ? Object.fromEntries(Object.entries(obj).filter(([k]) => !UNUSED[key].includes(k))) : obj);
const TUPLES = { FAQS: ['Question', 'Answer'] };
const HIDDEN = new Set(['tag', 'code', 'url']);
const HINTS = {
  tel: 'Used when someone taps to call. Country code, no spaces, e.g. +919945499971',
  wa: 'WhatsApp number: country code and digits only, e.g. 919945499971',
  mapEmbed: 'Google Maps address of the map: Maps > Share > Embed a map > copy only the link inside src="..."',
  heroHighlight: 'The part of the banner heading shown in orange. It must match the heading text exactly.',
  focus: 'Which part of the picture stays visible in the tall frame: left % and top %. Example: 50% 30% (centre, a little up). Try a few values.',
  src: 'Picture',
};
const LABELS = { img: 'Picture', src: 'Picture', alt: 'Picture description (for Google and screen readers)', tel: 'Phone number (for calling)', wa: 'WhatsApp number', focus: 'Visible part of the picture', title: 'Title on the photo', text: 'Line under the title' };
const humanize = (k) => LABELS[k] || String(k).replace(/_/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase());
const IMG_RE = /^\/(static|images)\/.+\.(png|jpe?g|webp|gif)$/i;
const isImage = (k, v) => typeof v === 'string' && (IMG_RE.test(v) || (/^(img|src|image|photo|cover)$/i.test(k) && v === ''));
const blankLike = (v) => {
  if (Array.isArray(v)) return v.map(blankLike);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, blankLike(x)]));
  return typeof v === 'number' ? 0 : typeof v === 'boolean' ? false : '';
};
const preview = (item) => {
  const first = Array.isArray(item) ? item[0] : Object.values(item || {}).find((x) => typeof x === 'string' && !IMG_RE.test(x));
  const t = String(first || '').replace(/\s+/g, ' ');
  return t.length > 60 ? `${t.slice(0, 60)}…` : t;
};
function Leaf({ k, v, onChange }) {
  const label = humanize(k);
  const hint = HINTS[k];
  if (isImage(k, v)) return <ImageField label={label} value={v} onChange={onChange} hint={hint !== 'Picture' ? hint : undefined} />;
  if (typeof v === 'boolean') return <label className="af"><span className="af__label"><input type="checkbox" checked={v} onChange={(e) => onChange(e.target.checked)} /> {label}</span></label>;
  if (typeof v === 'number') return <label className="af"><span className="af__label">{label}</span><input type="number" value={v} onChange={(e) => onChange(Number(e.target.value))} /></label>;
  const long = String(v).length > 80 || String(v).includes('\n');
  return (
    <label className="af">
      <span className="af__label">{label}</span>
      {long
        ? <textarea rows={Math.min(12, Math.max(3, Math.ceil(String(v).length / 85)))} value={v} onChange={(e) => onChange(e.target.value)} />
        : <input value={v} onChange={(e) => onChange(e.target.value)} />}
      {hint && <span className="af__hint">{hint}</span>}
    </label>
  );
}
function Node({ k, v, onChange, root, fixed, tuple }) {
  if (Array.isArray(v)) {
    const set = (i, x) => onChange(v.map((y, j) => (j === i ? x : y)));
    const move = (i, d) => { const a = [...v]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; onChange(a); };
    const remove = (i) => window.confirm('Remove this item?') && onChange(v.filter((_, j) => j !== i));
    const add = () => onChange([...v, v.length ? blankLike(v[v.length - 1]) : '']);
    const allStrings = v.every((x) => typeof x === 'string');
    const allImages = allStrings && v.length > 0 && v.every((x) => IMG_RE.test(x));
    return (
      <fieldset className="cfield">
        {!root && <legend>{humanize(k)}</legend>}
        {allImages ? (
          <div className="mgrid">
            {v.map((x, i) => (
              <div key={i} className="acard" style={{ padding: 10, margin: 0 }}>
                <ImageField compact value={x} onChange={(n) => set(i, n)} />
                <div className="arow-btns"><button type="button" className="abtn abtn--sm abtn--ghost" onClick={() => move(i, -1)}>←</button><button type="button" className="abtn abtn--sm abtn--ghost" onClick={() => move(i, 1)}>→</button><button type="button" className="abtn abtn--sm abtn--danger" onClick={() => remove(i)}>Remove</button></div>
              </div>
            ))}
          </div>
        ) : allStrings ? (
          v.map((x, i) => (
            <div key={i} className="crow"><input value={x} onChange={(e) => set(i, e.target.value)} aria-label={`${humanize(k)} ${i + 1}`} /><button type="button" className="abtn abtn--sm abtn--danger" onClick={() => remove(i)}>✕</button></div>
          ))
        ) : (
          v.map((item, i) => (
            <div key={i} className="acard cfield__item">
              <div className="acard__head">
                <strong>{i + 1}. {preview(item) || 'New item'}</strong>
                <span className="arow-btns" style={{ margin: 0 }}>
                  <button type="button" className="abtn abtn--sm abtn--ghost" onClick={() => move(i, -1)} disabled={i === 0}>↑</button>
                  <button type="button" className="abtn abtn--sm abtn--ghost" onClick={() => move(i, 1)} disabled={i === v.length - 1}>↓</button>
                  {!fixed && <button type="button" className="abtn abtn--sm abtn--danger" onClick={() => remove(i)}>Remove</button>}
                </span>
              </div>
              <Node k={`${k}_item`} v={item} onChange={(x) => set(i, x)} root fixed={fixed} tuple={tuple} />
            </div>
          ))
        )}
        {!fixed && <button type="button" className="abtn abtn--sm abtn--ghost" onClick={add}>+ Add {allStrings && !allImages ? 'line' : 'item'}</button>}
      </fieldset>
    );
  }
  if (v && typeof v === 'object') {
    return (
      <fieldset className="cfield">
        {!root && <legend>{humanize(k)}</legend>}
        <div className="aform">
          {Object.keys(v).filter((x) => !HIDDEN.has(x)).map((x) => <Node key={x} k={x} v={v[x]} onChange={(n) => onChange({ ...v, [x]: n })} fixed={fixed} />)}
        </div>
      </fieldset>
    );
  }
  return <Leaf k={k} v={v} onChange={onChange} />;
}
// A list of [question, answer] pairs: show each pair with real labels.
function Pairs({ labels, v, onChange }) {
  const set = (i, j, x) => onChange(v.map((p, a) => (a === i ? p.map((y, b) => (b === j ? x : y)) : p)));
  const move = (i, d) => { const a = [...v]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; onChange(a); };
  return (
    <>
      {v.map((p, i) => (
        <div key={i} className="acard cfield__item">
          <div className="acard__head">
            <strong>{i + 1}. {preview(p) || 'New item'}</strong>
            <span className="arow-btns" style={{ margin: 0 }}>
              <button type="button" className="abtn abtn--sm abtn--ghost" onClick={() => move(i, -1)} disabled={i === 0}>↑</button>
              <button type="button" className="abtn abtn--sm abtn--ghost" onClick={() => move(i, 1)} disabled={i === v.length - 1}>↓</button>
              <button type="button" className="abtn abtn--sm abtn--danger" onClick={() => window.confirm('Remove this item?') && onChange(v.filter((_, j) => j !== i))}>Remove</button>
            </span>
          </div>
          <div className="aform">
            {labels.map((l, j) => (
              <label key={l} className="af"><span className="af__label">{l}</span>
                {j === 1 ? <textarea rows={3} value={p[j] ?? ''} onChange={(e) => set(i, j, e.target.value)} /> : <input value={p[j] ?? ''} onChange={(e) => set(i, j, e.target.value)} />}
              </label>
            ))}
          </div>
        </div>
      ))}
      <button type="button" className="abtn abtn--sm abtn--ghost" onClick={() => onChange([...v, labels.map(() => '')])}>+ Add item</button>
    </>
  );
}
export function ContentList() {
  return (
    <>
      <h1>Website content</h1>
      <p className="muted">Choose what you want to change. Changes appear on the website as soon as you press <strong>Save changes</strong>. Phone numbers, address, social links, logo, menu and Google texts are in <strong>Site settings</strong>. Courses, trainers and policy pages have their own menu items.</p>
      <div className="csections">
        {SECTIONS.map((s) => (
          <Link key={s.key} to={`/admin/content/${s.key}`} className="acard csection">
            <strong>{s.title}</strong>
            <span className="muted small">{s.help}</span>
          </Link>
        ))}
      </div>
    </>
  );
}
export function ContentEdit() {
  const { key } = useParams();
  const navigate = useNavigate();
  const { reload } = useData();
  const meta = SECTIONS.find((s) => s.key === key);
  const initial = useMemo(() => (meta ? JSON.stringify(visible(key, currentContent(key))) : ''), [key, meta]);
  const [value, setValue] = useState(() => (meta ? JSON.parse(initial) : null));
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (meta) setValue(JSON.parse(initial)); setMsg(null); }, [initial, meta]);
  useEffect(() => {
    const warn = (e) => { if (value && JSON.stringify(value) !== initial) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [value, initial]);
  if (!meta || value === null) { navigate('/admin/content', { replace: true }); return null; }
  const dirty = JSON.stringify(value) !== initial;
  const save = async () => {
    setBusy(true); setMsg(null);
    try {
      const body = Array.isArray(value) ? value : { ...value };
      if (key === 'SITE') delete body.url;
      await api(`/admin/content/${key}`, { method: 'POST', body: { value: body } });
      await reload();
      setMsg({ type: 'ok', text: 'Saved. The website now shows your changes.' });
    } catch (x) { setMsg({ type: 'err', text: x.message }); } finally { setBusy(false); }
  };
  const reset = async () => {
    if (!window.confirm('Go back to the original text for this section? Your edits will be lost.')) return;
    setBusy(true); setMsg(null);
    try { await api(`/admin/content/${key}`, { method: 'DELETE' }); await reload(); setMsg({ type: 'ok', text: 'The original text is back.' }); } catch (x) { setMsg({ type: 'err', text: x.message }); } finally { setBusy(false); }
  };
  return (
    <>
      <p className="small"><Link to="/admin/content">← All website content</Link></p>
      <div className="ahead"><h1>{meta.title}</h1><a className="abtn abtn--ghost abtn--sm" href="/" target="_blank" rel="noopener noreferrer">Open website ↗</a></div>
      <p className="muted">{meta.help}</p>
      <Notice msg={msg} />
      <div className="acard">
        {TUPLES[key] ? <Pairs labels={TUPLES[key]} v={value} onChange={setValue} /> : <Node k={key} v={value} onChange={setValue} root fixed={meta.fixed} />}
      </div>
      <div className="savebar">
        <button className="abtn abtn--primary" onClick={save} disabled={busy || !dirty}>{busy ? 'Saving…' : 'Save changes'}</button>
        <button className="abtn abtn--ghost" onClick={reset} disabled={busy}>Use original text</button>
        {dirty && <span className="muted small">You have unsaved changes.</span>}
      </div>
    </>
  );
}
