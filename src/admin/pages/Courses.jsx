import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../lib/api';
import { Field, ImagePick, Notice, RichText, fmt, rs, useApi } from '../ui';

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
            <img src={c.logo} alt="" width="320" height="180" />
            <div>
              <h2><Link to={`/admin/courses/${c.id}`}>{c.name}</Link></h2>
              <p className="small muted">{c.duration} {UNITS[c.duration_type]} · {c.timing} · token {rs(c.price)} · {c.bookings} booking(s)</p>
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

function Materials({ courseId }) {
  const { data, reload } = useApi(`/admin/courses/${courseId}/materials`, [courseId]);
  const [title, setTitle] = useState('');
  const [file, setFile] = useState(null);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const add = async (e) => {
    e.preventDefault();
    setBusy(true); setMsg(null);
    try { await api(`/admin/courses/${courseId}/materials`, { method: 'POST', form: { title, file } }); setTitle(''); setFile(null); e.target.reset(); setMsg({ type: 'ok', text: 'File added.' }); reload(); }
    catch (x) { setMsg({ type: 'err', text: x.message }); } finally { setBusy(false); }
  };
  const act = async (path, method = 'POST', body) => { try { await api(path, { method, body }); reload(); } catch (x) { setMsg({ type: 'err', text: x.message }); } };
  return (
    <section className="acard">
      <h2>Course materials</h2>
      <p className="muted small">PDF notes and videos. Students see them in My Courses once their booking is confirmed.</p>
      <Notice msg={msg} />
      <ul className="alist">
        {data?.items.map((m) => (
          <li key={m.id} className={m.status ? '' : 'is-off'}>
            <strong>{m.type === 'video' ? '🎬' : '📄'} {m.title}</strong> <a className="small" href={m.url} target="_blank" rel="noopener noreferrer">open ↗</a>
            <div className="arow-btns">
              <button className="abtn abtn--sm abtn--ghost" onClick={() => act(`/admin/materials/${m.id}/status`, 'POST', { status: m.status ? 0 : 1 })}>{m.status ? 'Hide' : 'Show'}</button>
              <button className="abtn abtn--sm abtn--danger" onClick={() => window.confirm('Delete this file?') && act(`/admin/materials/${m.id}`, 'DELETE')}>Delete</button>
            </div>
          </li>
        ))}
        {data?.items.length === 0 && <li className="muted">No files yet.</li>}
      </ul>
      <form className="aform aform--inline" onSubmit={add}>
        <Field label="Title"><input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={200} placeholder="e.g. Charging section schematic" /></Field>
        <Field label="PDF or video (max 200 MB)"><input type="file" accept="application/pdf,video/mp4,video/webm,video/quicktime" onChange={(e) => setFile(e.target.files[0] || null)} required /></Field>
        <button className="abtn" disabled={busy}>{busy ? 'Uploading…' : 'Add file'}</button>
      </form>
    </section>
  );
}

function CourseTrainers({ courseId }) {
  const linked = useApi(`/admin/courses/${courseId}/trainers`, [courseId]);
  const all = useApi('/admin/trainers');
  const [pick, setPick] = useState('');
  const [msg, setMsg] = useState(null);
  const add = async () => {
    if (!pick) return;
    try { await api(`/admin/courses/${courseId}/trainers`, { method: 'POST', body: { instructor_id: Number(pick) } }); setPick(''); linked.reload(); } catch (x) { setMsg({ type: 'err', text: x.message }); }
  };
  const remove = async (id) => { try { await api(`/admin/course-trainers/${id}`, { method: 'DELETE' }); linked.reload(); } catch (x) { setMsg({ type: 'err', text: x.message }); } };
  return (
    <section className="acard">
      <h2>Trainers for this course</h2>
      <p className="muted small">Shown on the course page next to the founder. Only active trainers appear on the website.</p>
      <Notice msg={msg} />
      <ul className="alist">
        {linked.data?.items.map((t) => <li key={t.id}>{t.name} <span className="muted small">({t.expertise})</span> <button className="abtn abtn--sm abtn--ghost" onClick={() => remove(t.id)}>Remove</button></li>)}
        {linked.data?.items.length === 0 && <li className="muted">None linked.</li>}
      </ul>
      <div className="arow">
        <select value={pick} onChange={(e) => setPick(e.target.value)}>
          <option value="">Choose a trainer…</option>
          {all.data?.items.map((t) => <option key={t.id} value={t.id}>{t.name}{t.status ? '' : ' (hidden)'}</option>)}
        </select>
        <button className="abtn" onClick={add} disabled={!pick}>Link trainer</button>
      </div>
    </section>
  );
}

export function CourseEdit() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();
  const { data, error } = useApi(isNew ? '/admin/courses' : `/admin/courses/${id}`, [id]);
  const [v, setV] = useState(null);
  const [files, setFiles] = useState({ logo: null, back_logo: null });
  const [errs, setErrs] = useState({});
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!data) return;
    setV(isNew
      ? { name: '', subtitle: '', short_dec: '', category_id: 1, description: '<h2>Benefits Of Our Training Course</h2><ul><li>Course Completion Certificate</li></ul>', duration: 30, duration_type: 0, youtube_link: '', timing: '10:15 - 7:15 (Mon - Sat)', price: 250 }
      : data.course);
  }, [data, isNew]);
  if (error) return <div className="an an--err">{error}</div>;
  if (!v) return <p className="muted">Loading…</p>;
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setBusy(true); setErrs({}); setMsg(null);
    try {
      const fields = ['name', 'subtitle', 'short_dec', 'category_id', 'description', 'duration', 'duration_type', 'youtube_link', 'timing', 'price'];
      const form = Object.fromEntries(fields.map((k) => [k, v[k]]));
      const j = await api(isNew ? '/admin/courses' : `/admin/courses/${id}`, { method: 'POST', form: { ...form, ...files } });
      setMsg({ type: 'ok', text: 'Course saved.' });
      setFiles({ logo: null, back_logo: null });
      if (isNew) navigate(`/admin/courses/${j.course.id}`, { replace: true }); else setV(j.course);
    } catch (x) { setErrs(x.errors || {}); setMsg({ type: 'err', text: x.message }); } finally { setBusy(false); }
  };
  const del = async () => {
    if (!window.confirm('Delete this course permanently?')) return;
    try { await api(`/admin/courses/${id}`, { method: 'DELETE' }); navigate('/admin/courses'); } catch (x) { setMsg({ type: 'err', text: x.message }); }
  };

  return (
    <>
      <p><Link to="/admin/courses">← Courses</Link></p>
      <h1>{isNew ? 'Add course' : v.name}</h1>
      <form className="acard aform" onSubmit={save}>
        <Notice msg={msg} />
        <div className="arow">
          <Field label="Course name" error={errs.name} hint="Also sets the web address of the course page."><input value={v.name} onChange={set('name')} required maxLength={200} /></Field>
          <Field label="Subtitle" error={errs.subtitle}><input value={v.subtitle} onChange={set('subtitle')} maxLength={250} /></Field>
        </div>
        <Field label="Short description" error={errs.short_dec} hint="One or two sentences shown at the top of the course page."><textarea rows={2} value={v.short_dec} onChange={set('short_dec')} maxLength={600} /></Field>
        <div className="arow arow--4">
          <Field label="Duration" error={errs.duration}><input type="number" min="1" value={v.duration} onChange={set('duration')} /></Field>
          <Field label="Unit" error={errs.duration_type}><select value={v.duration_type} onChange={set('duration_type')}>{UNITS.map((u, i) => <option key={u} value={i}>{u}</option>)}</select></Field>
          <Field label="Token fee (₹)" error={errs.price}><input type="number" min="0" value={v.price} onChange={set('price')} /></Field>
          <Field label="Class timing" error={errs.timing}><input value={v.timing} onChange={set('timing')} placeholder="10:15 - 7:15 (Mon - Sat)" /></Field>
        </div>
        <Field label="YouTube preview link" error={errs.youtube_link}><input value={v.youtube_link} onChange={set('youtube_link')} placeholder="https://youtu.be/..." /></Field>
        <div className="arow">
          <ImagePick label="Course card image" current={v.logo} error={errs.logo} hint="Shown on course cards. 16:9, e.g. 800×450. Make sure any text in the image matches the details above." onFile={(f) => setFiles((x) => ({ ...x, logo: f }))} />
          <ImagePick label="Banner photo" current={v.back_logo} error={errs.back_logo} hint="Faint background behind the course page title." onFile={(f) => setFiles((x) => ({ ...x, back_logo: f }))} />
        </div>
        <Field label="Course description" error={errs.description} wide hint={'Keep a heading named "Benefits Of Our Training Course" followed by a bullet list. The website shows that list as ticks.'}>
          <RichText value={v.description} onChange={(html) => setV((o) => ({ ...o, description: html }))} minHeight={320} />
        </Field>
        <div className="arow-btns">
          <button className="abtn abtn--primary" disabled={busy}>{busy ? 'Saving…' : 'Save course'}</button>
          {!isNew && <a className="abtn abtn--ghost" href={`/courses/${v.slug}`} target="_blank" rel="noopener noreferrer">View on website ↗</a>}
          {!isNew && <button type="button" className="abtn abtn--danger" onClick={del}>Delete</button>}
        </div>
      </form>
      {!isNew && <div className="agrid2"><Materials courseId={id} /><CourseTrainers courseId={id} /></div>}
    </>
  );
}
