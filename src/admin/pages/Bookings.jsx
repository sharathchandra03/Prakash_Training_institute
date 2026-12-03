import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../../lib/api';
import { BOOKING_STATUS, Field, Notice, Pager, Pill, fmt, fmtDay, rs, useApi } from '../ui';

export function Bookings() {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') ?? '';
  const q = params.get('q') ?? '';
  const page = Number(params.get('page') || 1);
  const [search, setSearch] = useState(q);
  const path = `/admin/bookings?status=${status}&q=${encodeURIComponent(q)}&page=${page}&per=25`;
  const { data, error } = useApi(path, [path]);
  return (
    <>
      <h1>Bookings</h1>
      <p className="muted">Seats reserved by students. Confirm a booking to set the batch dates and open the course materials for the student.</p>
      <div className="atools">
        <div className="seg">
          {[['', 'All'], ...Object.entries(BOOKING_STATUS)].map(([v, l]) => (
            <button key={l} className={status === String(v) ? 'on' : ''} onClick={() => setParams({ status: v, q, page: '1' })}>{l}</button>
          ))}
        </div>
        <form className="asearch" onSubmit={(e) => { e.preventDefault(); setParams({ status, q: search, page: '1' }); }}>
          <input type="search" placeholder="Booking ID, name, mobile…" value={search} onChange={(e) => setSearch(e.target.value)} />
          <button className="abtn abtn--ghost">Search</button>
        </form>
      </div>
      {error && <div className="an an--err">{error}</div>}
      <div className="atable-wrap">
        <table className="atable">
          <thead><tr><th>Booking</th><th>Student</th><th>Course</th><th>Status</th><th>Token</th><th>Batch</th><th>Booked</th></tr></thead>
          <tbody>
            {data?.items.map((b) => (
              <tr key={b.id}>
                <td><Link to={`/admin/bookings/${b.id}`}>{b.booking_id}</Link></td>
                <td>{b.student}<div className="small muted">{b.mobile}</div></td>
                <td>{b.course}</td>
                <td><Pill status={Number(b.status)} /></td>
                <td>{rs(b.token_amount)}<div className="small muted">{String(b.transaction_id).startsWith('OFFLINE') ? 'Pay at centre' : b.transaction_id}</div></td>
                <td className="small">{fmtDay(b.start_date)} – {fmtDay(b.end_date)}</td>
                <td className="small">{fmt(b.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data && data.items.length === 0 && <p className="muted">No bookings.</p>}
      {data && <Pager page={data.page} per={data.per} total={data.total} onPage={(p) => setParams({ status, q, page: String(p) })} />}
    </>
  );
}

export function BookingEdit() {
  const { id } = useParams();
  const { data, error, reload } = useApi(`/admin/bookings/${id}`, [id]);
  const [v, setV] = useState(null);
  const [cert, setCert] = useState(null);
  const [errs, setErrs] = useState({});
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (data?.booking) {
      const b = data.booking;
      setV({ status: String(b.status), start_date: b.start_date || '', end_date: b.end_date || '', total_price: b.total_price ?? '', note: b.note || '' });
    }
  }, [data]);
  if (error) return <div className="an an--err">{error}</div>;
  if (!data || !v) return <p className="muted">Loading…</p>;
  const b = data.booking;

  const save = async (e) => {
    e.preventDefault();
    setBusy(true); setErrs({}); setMsg(null);
    try {
      await api(`/admin/bookings/${id}`, { method: 'POST', form: { ...v, certificate: cert } });
      setMsg({ type: 'ok', text: 'Booking saved. The student has been emailed if the status changed.' });
      setCert(null); reload();
    } catch (x) { setErrs(x.errors || {}); setMsg({ type: 'err', text: x.message }); } finally { setBusy(false); }
  };
  return (
    <>
      <p><Link to="/admin/bookings">← Bookings</Link></p>
      <h1>Booking {b.booking_id}</h1>
      <div className="agrid2">
        <section className="acard">
          <h2>Details</h2>
          <dl className="adl">
            <dt>Student</dt><dd><Link to={`/admin/students/${b.student_id}`}>{b.student}</Link></dd>
            <dt>Mobile</dt><dd><a href={`tel:${b.mobile}`}>{b.mobile}</a></dd>
            <dt>Email</dt><dd><a href={`mailto:${b.email}`}>{b.email}</a></dd>
            <dt>Course</dt><dd>{b.course}</dd>
            <dt>Token fee</dt><dd>{rs(b.token_amount)}</dd>
            <dt>Payment</dt><dd>{String(b.transaction_id).startsWith('OFFLINE') ? 'Pay at the centre (no online payment)' : b.transaction_id}</dd>
            <dt>Booked</dt><dd>{fmt(b.created_at)}</dd>
            <dt>Current status</dt><dd><Pill status={Number(b.status)} /></dd>
          </dl>
        </section>
        <form className="acard aform" onSubmit={save}>
          <h2>Update</h2>
          <Notice msg={msg} />
          <Field label="Status" error={errs.status}>
            <select value={v.status} onChange={(e) => setV({ ...v, status: e.target.value })}>
              {Object.entries(BOOKING_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </Field>
          <div className="arow">
            <Field label="Batch start" error={errs.start_date}><input type="date" value={v.start_date} onChange={(e) => setV({ ...v, start_date: e.target.value })} /></Field>
            <Field label="Batch end" error={errs.end_date}><input type="date" value={v.end_date} onChange={(e) => setV({ ...v, end_date: e.target.value })} /></Field>
          </div>
          <Field label="Full course fee (₹)" error={errs.total_price} hint="Shown to the student in My Courses."><input inputMode="decimal" value={v.total_price} onChange={(e) => setV({ ...v, total_price: e.target.value })} /></Field>
          <Field label="Note to the student" hint="Visible in My Courses."><textarea rows={3} value={v.note} onChange={(e) => setV({ ...v, note: e.target.value })} /></Field>
          <Field label="Certificate (image or PDF)" error={errs.certificate} hint={b.certificate_url ? 'Uploading a new file replaces the current one.' : 'Upload when the student completes the course.'}>
            <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(e) => setCert(e.target.files[0] || null)} />
          </Field>
          {b.certificate_url && <p><a href={b.certificate_url} target="_blank" rel="noopener noreferrer">View current certificate ↗</a></p>}
          <button className="abtn abtn--primary" disabled={busy}>{busy ? 'Saving…' : 'Save booking'}</button>
        </form>
      </div>
    </>
  );
}
