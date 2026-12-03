import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../../lib/api';
import { Notice, Pager, Pill, fmt, fmtDay, useApi } from '../ui';

export function Students() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const page = Number(params.get('page') || 1);
  const [search, setSearch] = useState(q);
  const path = `/admin/students?q=${encodeURIComponent(q)}&page=${page}&per=25`;
  const { data, error } = useApi(path, [path]);
  return (
    <>
      <h1>Students</h1>
      <p className="muted">Students who registered on the website.</p>
      <form className="asearch" onSubmit={(e) => { e.preventDefault(); setParams({ q: search, page: '1' }); }}>
        <input type="search" placeholder="Name, mobile or email…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <button className="abtn abtn--ghost">Search</button>
      </form>
      {error && <div className="an an--err">{error}</div>}
      <div className="atable-wrap">
        <table className="atable">
          <thead><tr><th>Name</th><th>Mobile</th><th>Email</th><th>City</th><th>Bookings</th><th>Joined</th><th /></tr></thead>
          <tbody>
            {data?.items.map((s) => (
              <tr key={s.id}>
                <td><Link to={`/admin/students/${s.id}`}>{s.name}</Link></td>
                <td><a href={`tel:${s.mobile}`}>{s.mobile}</a></td>
                <td className="small">{s.email}</td>
                <td>{s.city}</td>
                <td>{s.bookings}</td>
                <td className="small">{fmtDay(s.created_at)}</td>
                <td>{Number(s.blocked) === 1 && <span className="pill pill--off">Blocked</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data && <Pager page={data.page} per={data.per} total={data.total} onPage={(p) => setParams({ q, page: String(p) })} />}
    </>
  );
}

export function StudentView() {
  const { id } = useParams();
  const { data, error, reload } = useApi(`/admin/students/${id}`, [id]);
  const [msg, setMsg] = useState(null);
  if (error) return <div className="an an--err">{error}</div>;
  if (!data) return <p className="muted">Loading…</p>;
  const s = data.student;
  const toggle = async () => {
    const block = s.blocked ? 0 : 1;
    if (block && !window.confirm(`Block ${s.name}? They will not be able to log in.`)) return;
    try { await api(`/admin/students/${id}/block`, { method: 'POST', body: { blocked: block } }); setMsg({ type: 'ok', text: block ? 'Student blocked.' : 'Student unblocked.' }); reload(); } catch (x) { setMsg({ type: 'err', text: x.message }); }
  };
  return (
    <>
      <p><Link to="/admin/students">← Students</Link></p>
      <h1>{s.name}</h1>
      <Notice msg={msg} />
      <div className="agrid2">
        <section className="acard">
          {s.photo && <img className="aavatar" src={s.photo} alt="" width="96" height="96" />}
          <dl className="adl">
            <dt>Mobile</dt><dd><a href={`tel:${s.mobile}`}>{s.mobile}</a> · <a href={`https://wa.me/91${String(s.mobile).slice(-10)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a></dd>
            <dt>Email</dt><dd><a href={`mailto:${s.email}`}>{s.email}</a></dd>
            <dt>Education</dt><dd>{s.education || '—'}</dd>
            <dt>Address</dt><dd>{s.address}<br />{[s.city, s.state, s.country].filter(Boolean).join(', ')} {s.pincode}</dd>
            <dt>Joined</dt><dd>{fmt(s.created_at)}</dd>
            <dt>Account</dt><dd>{s.blocked ? <span className="pill pill--off">Blocked</span> : <span className="pill pill--ok">Active</span>}</dd>
          </dl>
          <button className={`abtn ${s.blocked ? '' : 'abtn--danger'}`} onClick={toggle}>{s.blocked ? 'Unblock student' : 'Block student'}</button>
        </section>
        <section className="acard">
          <h2>Bookings</h2>
          {data.bookings.length === 0 ? <p className="muted">No bookings.</p> : (
            <ul className="alist">
              {data.bookings.map((b) => (
                <li key={b.id}><Link to={`/admin/bookings/${b.id}`}>{b.booking_id}</Link> <Pill status={Number(b.status)} /><div className="small">{b.course} · {fmt(b.created_at)}</div></li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
