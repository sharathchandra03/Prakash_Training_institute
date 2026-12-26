import { useState } from 'react';
import { api } from '../../lib/api';
import { Field, ImagePick, Notice, useApi } from '../ui';

const EMPTY = { id: null, name: '', expertise: '', experience: '', trained: '', education: '', languages: '', bio: '', email: '', mobile: '' };

export function Trainers() {
  const { data, error, reload } = useApi('/admin/trainers');
  const [v, setV] = useState(null);
  const [photo, setPhoto] = useState(null);
  const [errs, setErrs] = useState({});
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setBusy(true); setErrs({}); setMsg(null);
    try {
      await api(v.id ? `/admin/trainers/${v.id}` : '/admin/trainers', { method: 'POST', form: { ...v, photo } });
      setMsg({ type: 'ok', text: 'Trainer saved.' }); setV(null); setPhoto(null); reload();
    } catch (x) { setErrs(x.errors || {}); setMsg({ type: 'err', text: x.message }); } finally { setBusy(false); }
  };
  const act = async (path, method, body, done) => {
    try { await api(path, { method, body }); setMsg({ type: 'ok', text: done }); reload(); } catch (x) { setMsg({ type: 'err', text: x.message }); }
  };

  return (
    <>
      <div className="ahead"><h1>Trainers</h1><button className="abtn abtn--primary" onClick={() => { setV({ ...EMPTY }); setPhoto(null); setErrs({}); }}>+ Add trainer</button></div>
      <p className="muted">Keep the records of your trainers here: details, photo and which courses they teach. Only add real trainers with accurate details. The founder is not listed here.</p>
      <p className="an an--warn small">The public website does not show this list yet. Trainers you add here are stored safely but are not displayed to visitors.</p>
      <Notice msg={msg} />
      {error && <div className="an an--err">{error}</div>}
      {v && (
        <form className="acard aform" onSubmit={save}>
          <h2>{v.id ? `Edit ${v.name}` : 'New trainer'}</h2>
          <div className="arow">
            <Field label="Name" error={errs.name}><input value={v.name} onChange={set('name')} required maxLength={120} /></Field>
            <Field label="Teaches" error={errs.expertise} hint="e.g. iPhone chip-level repair"><input value={v.expertise} onChange={set('expertise')} required maxLength={120} /></Field>
          </div>
          <div className="arow arow--3">
            <Field label="Experience"><input value={v.experience} onChange={set('experience')} placeholder="e.g. 8 years" maxLength={60} /></Field>
            <Field label="Students trained"><input value={v.trained} onChange={set('trained')} placeholder="Leave empty if not known" maxLength={60} /></Field>
            <Field label="Languages"><input value={v.languages} onChange={set('languages')} placeholder="Hindi, English, Kannada" maxLength={200} /></Field>
          </div>
          <Field label="Training / qualification"><input value={v.education} onChange={set('education')} maxLength={160} /></Field>
          <Field label="Short bio"><textarea rows={3} value={v.bio} onChange={set('bio')} maxLength={1500} /></Field>
          <div className="arow">
            <Field label="Email (not shown on website)" error={errs.email}><input type="email" value={v.email} onChange={set('email')} /></Field>
            <Field label="Mobile (not shown on website)" error={errs.mobile}><input value={v.mobile} onChange={set('mobile')} inputMode="tel" placeholder="10-digit number" /></Field>
          </div>
          <ImagePick label="Photo" current={v.img} error={errs.photo} onFile={setPhoto} hint="A real photo of this trainer." />
          <div className="arow-btns">
            <button className="abtn abtn--primary" disabled={busy}>{busy ? 'Saving…' : 'Save trainer'}</button>
            <button type="button" className="abtn abtn--ghost" onClick={() => setV(null)}>Cancel</button>
          </div>
        </form>
      )}
      {data && data.items.length === 0 && !v && <div className="acard"><p className="muted" style={{ margin: 0 }}>No trainers added yet. Press <strong>+ Add trainer</strong> to add the first one.</p></div>}
      <div className="atrainers">
        {data?.items.map((t) => (
          <article key={t.id} className={`acard atrainer${t.status ? '' : ' is-off'}`}>
            {t.img && <img src={t.img} alt="" width="96" height="96" />}
            <div>
              <h2>{t.name}</h2>
              <p className="small muted">{t.expertise}{t.experience ? ` · ${t.experience}` : ''}</p>
              {!t.status && <p className="small"><span className="pill pill--off">Hidden from website</span></p>}
              <div className="arow-btns">
                <button className="abtn abtn--sm" onClick={() => { setV({ ...EMPTY, ...t }); setPhoto(null); setErrs({}); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Edit</button>
                <button className="abtn abtn--sm abtn--ghost" onClick={() => act(`/admin/trainers/${t.id}/status`, 'POST', { status: t.status ? 0 : 1 }, t.status ? 'Hidden.' : 'Shown on website.')}>{t.status ? 'Hide' : 'Show'}</button>
                <button className="abtn abtn--sm abtn--danger" onClick={() => window.confirm(`Delete ${t.name}?`) && act(`/admin/trainers/${t.id}`, 'DELETE', undefined, 'Deleted.')}>Delete</button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
