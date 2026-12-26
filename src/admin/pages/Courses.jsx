import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../lib/api';
import { Field, ImagePick, Notice, RichText, fmt, useApi } from '../ui';
import { FITS, FRAMES, HERO_DEFAULTS, POSITIONS, RATIOS, THEMES, heroCss, heroStyle } from '../../data/heroStyle';

const UNITS = ['Days', 'Months', 'Years'];

export function Courses() {
  const { data, error, reload } = useApi('/admin/courses');
  const [msg, setMsg] = useState(null);
  const toggle = async (c) => {
    try { await api(`/admin/courses/${c.id}/status`, { method: 'POST', body: { status: c.status ? 0 : 1 } }); reload(); } catch (x) { setMsg({ type: 'err', text: x.message }); }
  };
  return (
    <>
      <div className="ahead"><h1>Courses</h1><Link className="abtn abtn--primary" to="/admin/courses/new">+ Add course</Link></div>
      <p className="muted">Changes appear on the website straight away. Hidden courses stay in the database but are not shown.</p>
      <Notice msg={msg} />
      {error && <div className="an an--err">{error}</div>}
      <div className="acourses">
        {data?.items.map((c) => (
          <article key={c.id} className={`acard acourse${c.status ? '' : ' is-off'}`}>
            {c.logo ? <img src={c.logo} alt="" width="320" height="180" /> : <div className="acourse__ph">{c.kind || 'course'}</div>}
            <div>
              <h2><Link to={`/admin/courses/${c.id}`}>{c.name}</Link></h2>
              <p className="small muted">{c.duration_label || (c.duration ? `${c.duration} ${UNITS[c.duration_type]}` : '—')} · {c.timing}</p>
              <p className="small muted">Updated {fmt(c.updated_at)}</p>
              <div className="arow-btns">
                <Link className="abtn abtn--sm" to={`/admin/courses/${c.id}`}>Edit</Link>
                <button className="abtn abtn--sm abtn--ghost" onClick={() => toggle(c)}>{c.status ? 'Hide from website' : 'Show on website'}</button>
                <a className="abtn abtn--sm abtn--ghost" href={`/courses/${c.slug}`} target="_blank" rel="noopener noreferrer">View ↗</a>
              </div>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

/** Pictures and look of the course page banner, with a live preview. */
function HeroPictures({ v, setV, files, setFiles, drop, setDrop, errs = {} }) {
  const style = heroStyle(v.hero_style);
  const setStyle = (k, val) => setV((o) => ({ ...o, hero_style: { ...heroStyle(o.hero_style), [k]: val } }));
  const urls = useMemo(() => ({
    logo: files.logo ? URL.createObjectURL(files.logo) : '',
    back: files.back_logo ? URL.createObjectURL(files.back_logo) : '',
    hero: files.hero_image ? URL.createObjectURL(files.hero_image) : '',
  }), [files]);
  useEffect(() => () => Object.values(urls).forEach((u) => u && URL.revokeObjectURL(u)), [urls]);
  const bg = drop.back_logo ? '' : (urls.back || v.back_logo);
  const inside = drop.hero_image ? (drop.logo ? '' : (urls.logo || v.logo)) : (urls.hero || v.hero_image || urls.logo || v.logo);
  const css = heroCss(style);
  const pick = (label, k, hint) => (
    <div key={k}>
      <ImagePick label={label} current={drop[k] ? '' : v[k]} hint={hint} error={errs[k]} onFile={(f) => { setFiles((x) => ({ ...x, [k]: f })); if (f) setDrop((d) => ({ ...d, [k]: false })); }} />
      {v[k] && !files[k] && <label className="acheck"><input type="checkbox" checked={!!drop[k]} onChange={(e) => setDrop((d) => ({ ...d, [k]: e.target.checked }))} /> Remove this picture on save</label>}
    </div>
  );
  const sel = (label, k, options, hint) => (
    <Field key={k} label={label} hint={hint}><select value={style[k]} onChange={(e) => setStyle(k, e.target.value)}>{options.map(([val, text]) => <option key={val} value={val}>{text}</option>)}</select></Field>
  );
  const range = (label, k, min, max, unit, hint) => (
    <Field key={k} label={`${label}: ${style[k]}${unit}`} hint={hint}><input type="range" min={min} max={max} value={style[k]} onChange={(e) => setStyle(k, Number(e.target.value))} /></Field>
  );
  return (
    <div className="hpics">
      <h2>Course page pictures and look</h2>
      <p className="muted small">Choose the picture on the course card, the picture inside the page banner and the banner background separately. The preview shows your choices before you save.</p>
      <div className="hpick">
        <div className="hpick__controls">
          <div className="arow arow--3">
            {pick("1. Course card picture", "logo", "Shown on the Courses page and Home page cards.")}
            {pick("2. Picture inside the banner", "hero_image", "The picture on the right of the course page title. Empty = uses the card picture.")}
            {pick("3. Banner background", "back_logo", "Faint photo behind the course page title.")}
          </div>
          <h3 className="hpick__h">Banner background</h3>
          <div className="arow">
            <Field label="Colour"><select value={style.bg_theme} onChange={(e) => setStyle('bg_theme', e.target.value)}>{Object.entries(THEMES).map(([k, t]) => <option key={k} value={k}>{t.label}</option>)}</select></Field>
            <Field label="Background photo"><select value={style.bg_show} onChange={(e) => setStyle('bg_show', Number(e.target.value))}><option value={1}>Show the photo</option><option value={0}>Colour only (hide photo)</option></select></Field>
          </div>
          <div className="arow arow--3">
            {range("Photo strength", "bg_opacity", 0, 100, "%")}
            {range("Photo blur", "bg_blur", 0, 20, "px")}
            {sel("Photo position", "bg_position", POSITIONS)}
          </div>
          <h3 className="hpick__h">Picture inside the banner</h3>
          <div className="arow">
            <Field label="Show picture"><select value={style.img_show} onChange={(e) => setStyle('img_show', Number(e.target.value))}><option value={1}>Show</option><option value={0}>Hide</option></select></Field>
            {sel("Frame", "img_frame", FRAMES)}
          </div>
          <div className="arow arow--3">
            {sel("Shape", "img_ratio", RATIOS)}
            {sel("Fit", "img_fit", FITS)}
            {sel("Focus area", "img_position", POSITIONS, "Which part stays visible when cropped.")}
          </div>
          {range("Zoom", "img_zoom", 100, 160, "%")}
          <div className="arow-btns"><button type="button" className="abtn abtn--sm abtn--ghost" onClick={() => setV((o) => ({ ...o, hero_style: { ...HERO_DEFAULTS } }))}>Reset look to default</button></div>
        </div>
        <div className="hpick__prev" style={css.section}>
          {bg && style.bg_show ? <div className="hpick__bg" style={{ backgroundImage: `url(${bg})`, backgroundSize: 'cover', ...css.bg }} /> : null}
          <div className="hpick__row">
            <div className="hpick__txt"><b>{v.name || 'Course name'}</b><i /><i /><u /></div>
            {style.img_show ? (
              <figure className={`hpick__fig hpick__fig--${style.img_frame}`}>
                <div className="hpick__clip">{inside ? <img src={inside} alt="" style={css.img} /> : <span>No picture</span>}</div>
              </figure>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
export function CourseEdit() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();
  const { data, error } = useApi(isNew ? '/admin/courses' : `/admin/courses/${id}`, [id]);
  const [v, setV] = useState(null);
  const [files, setFiles] = useState({ logo: null, back_logo: null, hero_image: null });
  const [drop, setDrop] = useState({});
  const [errs, setErrs] = useState({});
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!data) return;
    setV(isNew
      ? { name: '', subtitle: '', short_dec: '', category_id: 1, description: '<h2>Benefits Of Our Training Course</h2><ul><li>Course Completion Certificate</li></ul>', duration: 0, duration_type: 0, youtube_link: '', timing: '10:15 AM – 7:15 PM (Mon – Sat)', kind: '', course_level: 'Beginner friendly', cta_label: 'Enroll Now', duration_label: '', card_points: '' }
      : data.course);
  }, [data, isNew]);
  if (error) return <div className="an an--err">{error}</div>;
  if (!v) return <p className="muted">Loading…</p>;
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setBusy(true); setErrs({}); setMsg(null);
    try {
      const fields = ['name', 'subtitle', 'short_dec', 'category_id', 'description', 'duration', 'duration_type', 'youtube_link', 'timing', 'kind', 'course_level', 'cta_label', 'duration_label', 'card_points'];
      const form = Object.fromEntries(fields.map((k) => [k, v[k]]));
      form.hero_style = JSON.stringify(heroStyle(v.hero_style));
      ['logo', 'back_logo', 'hero_image'].forEach((k) => { if (drop[k]) form[`remove_${k}`] = 1; });
      const j = await api(isNew ? '/admin/courses' : `/admin/courses/${id}`, { method: 'POST', form: { ...form, ...files } });
      setMsg({ type: 'ok', text: 'Course saved.' });
      setFiles({ logo: null, back_logo: null, hero_image: null }); setDrop({});
      if (isNew) navigate(`/admin/courses/${j.course.id}`, { replace: true }); else setV(j.course);
    } catch (x) { setErrs(x.errors || {}); setMsg({ type: 'err', text: x.message }); } finally { setBusy(false); }
  };
  const del = async () => {
    if (!window.confirm(`Delete "${v.name}" permanently? Visitors will no longer find the page. A course that has enquiries cannot be deleted. Hide it instead.`)) return;
    try { await api(`/admin/courses/${id}`, { method: 'DELETE' }); navigate('/admin/courses'); } catch (x) { setMsg({ type: 'err', text: x.message }); }
  };

  return (
    <>
      <p><Link to="/admin/courses">← Courses</Link></p>
      <h1>{isNew ? 'Add course' : v.name}</h1>
      <form className="acard aform" onSubmit={save}>
        <Notice msg={msg} />
        <div className="arow">
          <Field label="Course name" error={errs.name} hint={isNew ? 'Also sets the web address of the course page.' : `The web address is /courses/${v.slug}. Renaming the course changes the address, so old links and Google results stop working.`}><input value={v.name} onChange={set('name')} required maxLength={200} /></Field>
          <Field label="Subtitle" error={errs.subtitle}><input value={v.subtitle} onChange={set('subtitle')} maxLength={250} /></Field>
        </div>
        <Field label="Short description" error={errs.short_dec} hint="One or two sentences shown at the top of the course page."><textarea rows={2} value={v.short_dec} onChange={set('short_dec')} maxLength={600} /></Field>
        <div className="arow">
          <Field label="Course type" hint="Decides the artwork on the course card and where it appears on the Courses page.">
            <select value={v.kind} onChange={set('kind')}>
              <option value="">Other</option><option value="mobile">Mobile</option><option value="laptop">Laptop</option><option value="combo">Combo (mobile + laptop)</option>
              <option value="custom">Customised</option><option value="master">Master / Advanced level</option>
            </select>
          </Field>
          <Field label="Who is it for (label on the card)" error={errs.course_level} hint="For example: Beginner friendly, Any level, Experienced technicians only."><input value={v.course_level} onChange={set('course_level')} maxLength={80} /></Field>
        </div>
        <div className="arow">
          <Field label="Button text (each course should have its own)" hint="The button opens the enquiry form with this course chosen."><input value={v.cta_label} onChange={set('cta_label')} maxLength={60} placeholder="Start Mobile Repair Training" /></Field>
          <Field label="Duration text" error={errs.duration_label} hint="Shown as typed, for example: 30 days (Mon – Sat) or 3 months (weekend)."><input value={v.duration_label} onChange={set('duration_label')} maxLength={160} /></Field>
        </div>
        <Field label="Class timing" error={errs.timing}><input value={v.timing} onChange={set('timing')} maxLength={160} placeholder="10:15 AM – 7:15 PM (Mon – Sat)" /></Field>
        <Field label="Three short points for the course card (one per line)" hint="For example: Android and iPhone in one course"><textarea rows={3} value={v.card_points} onChange={set('card_points')} maxLength={600} /></Field>
        <Field label="YouTube preview link" error={errs.youtube_link}><input value={v.youtube_link} onChange={set('youtube_link')} placeholder="https://youtu.be/..." /></Field>
        <HeroPictures v={v} setV={setV} files={files} setFiles={setFiles} drop={drop} setDrop={setDrop} errs={errs} />
        <Field label="Course description" error={errs.description} wide hint={'Keep a heading named "Benefits Of Our Training Course" followed by a bullet list. The website shows that list as ticks.'}>
          <RichText value={v.description} onChange={(html) => setV((o) => ({ ...o, description: html }))} minHeight={320} />
        </Field>
        <div className="arow-btns">
          <button className="abtn abtn--primary" disabled={busy}>{busy ? 'Saving…' : 'Save course'}</button>
          {!isNew && <a className="abtn abtn--ghost" href={`/courses/${v.slug}`} target="_blank" rel="noopener noreferrer">View on website ↗</a>}
          {!isNew && <button type="button" className="abtn abtn--danger" onClick={del}>Delete</button>}
        </div>
      </form>
    </>
  );
}
