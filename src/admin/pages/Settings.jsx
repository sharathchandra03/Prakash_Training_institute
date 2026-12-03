import { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { Field, Notice, RichText, fmt, useApi } from '../ui';

export function Settings() {
  const { data, error } = useApi('/admin/settings');
  const [v, setV] = useState(null);
  const [msg, setMsg] = useState(null);
  const [errs, setErrs] = useState({});
  useEffect(() => { if (data) setV(data.settings); }, [data]);
  if (error) return <div className="an an--err">{error}</div>;
  if (!v) return <p className="muted">Loading…</p>;
  const save = async (e) => {
    e.preventDefault(); setMsg(null); setErrs({});
    try { await api('/admin/settings', { method: 'POST', body: v }); setMsg({ type: 'ok', text: 'Saved. The website shows the new values on the next page load.' }); }
    catch (x) { setErrs(x.errors || {}); setMsg({ type: 'err', text: x.message }); }
  };
  return (
    <>
      <h1>Settings</h1>
      <form className="acard aform" onSubmit={save}>
        <Notice msg={msg} />
        <Field label="Students trained" error={errs.students_trained} hint="Shown on the home page and in the FAQ. Use a number you can back up from your records, e.g. 3,000+.">
          <input value={v.students_trained || ''} onChange={(e) => setV({ ...v, students_trained: e.target.value })} maxLength={20} />
        </Field>
        <Field label="Year founded" error={errs.founded_year} hint="Used for “years of experience”.">
          <input value={v.founded_year || ''} onChange={(e) => setV({ ...v, founded_year: e.target.value })} maxLength={4} inputMode="numeric" />
        </Field>
        <Field label="Google reviews link" error={errs.google_reviews_url} hint="Your Google Business profile, so visitors can read your real reviews.">
          <input value={v.google_reviews_url || ''} onChange={(e) => setV({ ...v, google_reviews_url: e.target.value })} />
        </Field>
        <Field label="Public contact email" error={errs.contact_email} hint="Shown on the Contact page and in the footer. Use a mailbox you check.">
          <input type="email" value={v.contact_email || ''} onChange={(e) => setV({ ...v, contact_email: e.target.value })} maxLength={160} />
        </Field>
        <Field label="Google Analytics ID (optional)" error={errs.ga_id} hint="Looks like G-XXXXXXXXXX. Leave empty to turn tracking off.">
          <input value={v.ga_id || ''} onChange={(e) => setV({ ...v, ga_id: e.target.value.trim().toUpperCase() })} maxLength={20} />
        </Field>
        <button className="abtn abtn--primary">Save settings</button>
      </form>
    </>
  );
}

export function Pages() {
  const { data, error, reload } = useApi('/admin/pages');
  const [edit, setEdit] = useState(null);
  const [msg, setMsg] = useState(null);
  if (error) return <div className="an an--err">{error}</div>;
  const save = async () => {
    try { await api(`/admin/pages/${edit.id}`, { method: 'POST', body: { html: edit.html } }); setMsg({ type: 'ok', text: `${edit.name} saved.` }); setEdit(null); reload(); }
    catch (x) { setMsg({ type: 'err', text: x.message }); }
  };
  return (
    <>
      <h1>Policy pages</h1>
      <p className="muted">Terms &amp; Conditions, Privacy Policy and Cookie Policy.</p>
      <Notice msg={msg} />
      {edit ? (
        <section className="acard aform">
          <h2>{edit.name}</h2>
          <RichText value={edit.html} onChange={(html) => setEdit((e) => ({ ...e, html }))} minHeight={420} />
          <div className="arow-btns">
            <button className="abtn abtn--primary" onClick={save}>Save page</button>
            <button className="abtn abtn--ghost" onClick={() => setEdit(null)}>Cancel</button>
            <a className="abtn abtn--ghost" href={`/${edit.slug}`} target="_blank" rel="noopener noreferrer">View ↗</a>
          </div>
        </section>
      ) : (
        <ul className="alist acard">
          {data?.items.map((p) => (
            <li key={p.id}><strong>{p.name}</strong> <span className="muted small">updated {fmt(p.updated)}</span> <button className="abtn abtn--sm" onClick={() => setEdit(p)}>Edit</button></li>
          ))}
        </ul>
      )}
    </>
  );
}

export function Password() {
  const [v, setV] = useState({ current: '', password: '', password2: '' });
  const [msg, setMsg] = useState(null);
  const [errs, setErrs] = useState({});
  const save = async (e) => {
    e.preventDefault(); setMsg(null); setErrs({});
    if (v.password !== v.password2) { setErrs({ password2: 'The passwords do not match.' }); return; }
    try { await api('/admin/password', { method: 'POST', body: v }); setMsg({ type: 'ok', text: 'Password changed.' }); setV({ current: '', password: '', password2: '' }); }
    catch (x) { setErrs(x.errors || {}); setMsg({ type: 'err', text: x.message }); }
  };
  return (
    <>
      <h1>Change password</h1>
      <form className="acard aform aform--narrow" onSubmit={save}>
        <Notice msg={msg} />
        <Field label="Current password" error={errs.current}><input type="password" autoComplete="current-password" value={v.current} onChange={(e) => setV({ ...v, current: e.target.value })} required /></Field>
        <Field label="New password (10+ characters)" error={errs.password}><input type="password" autoComplete="new-password" minLength={10} value={v.password} onChange={(e) => setV({ ...v, password: e.target.value })} required /></Field>
        <Field label="Repeat new password" error={errs.password2}><input type="password" autoComplete="new-password" value={v.password2} onChange={(e) => setV({ ...v, password2: e.target.value })} required /></Field>
        <button className="abtn abtn--primary">Change password</button>
      </form>
    </>
  );
}
