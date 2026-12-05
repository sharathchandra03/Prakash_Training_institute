import { useState } from 'react';
import { api } from '../../lib/api';
import { Field, Notice, RichText, fmt, useApi } from '../ui';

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
