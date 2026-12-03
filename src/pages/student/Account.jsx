import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useParams } from 'react-router-dom';
import Icon from '../../components/Icon';
import { PageHero } from '../../components/Blocks';
import useSeo from '../../hooks/useSeo';
import { api } from '../../lib/api';
import { useData } from '../../lib/data';
import { SITE, rupees } from '../../data/site';
import { ProfileFields } from './Auth';

/** Redirects to login when nobody is logged in, then comes back here. */
export function RequireStudent({ children }) {
  const { student, ready } = useData();
  const loc = useLocation();
  if (!ready) return <div className="sec"><div className="container center muted">Loading...</div></div>;
  if (!student) return <Navigate to={`/login?next=${encodeURIComponent(loc.pathname + loc.search)}`} replace />;
  return children;
}

const STATUS_CLASS = { 0: 'pending', 1: 'ok', 2: 'done', 3: 'off' };
export const StatusPill = ({ status, label }) => <span className={`pill pill--${STATUS_CLASS[status] || 'pending'}`}>{label}</span>;
const fmtDate = (d) => (d ? new Date(d.replace(' ', 'T')).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');

function AccountNav() {
  return (
    <nav className="acct-nav" aria-label="Account">
      <Link to="/mycourses">My Courses</Link>
      <Link to="/account">Profile</Link>
      <LogoutButton className="link-btn" />
    </nav>
  );
}

export function LogoutButton({ className = '' }) {
  return (
    <button type="button" className={className} onClick={async () => {
      if (!window.confirm('Are you sure you want to log out?')) return;
      try { await api('/auth/logout', { method: 'POST' }); } catch { /* ignore */ }
      // Full reload to the home page: clears every bit of the student's data from memory.
      window.location.assign('/');
    }}>Logout</button>
  );
}

export function MyCourses() {
  useSeo({ title: 'My Courses', path: 'mycourses', noindex: true });
  const { student } = useData();
  const [items, setItems] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api('/me/bookings').then((j) => setItems(j.bookings)).catch((x) => setErr(x.message)); }, []);
  return (
    <>
      <PageHero title="My Courses" lead={`Hello ${student.name.split(' ')[0]}. Your bookings, batch dates, materials and certificates.`} variant={1} />
      <section className="sec">
        <div className="container">
          <AccountNav />
          {err && <div className="alert alert--error">{err}</div>}
          {items === null && !err && <p className="muted">Loading...</p>}
          {items && items.length === 0 && (
            <div className="empty panel">
              <h2>No bookings yet</h2>
              <p className="muted">Choose a course and reserve your seat with the token fee.</p>
              <Link className="btn btn--blue" to="/courses"><span>Browse courses <Icon name="arrow" size={16} /></span></Link>
            </div>
          )}
          <div className="bookings">
            {items?.map((b) => (
              <Link key={b.id} to={`/mycourses/${b.id}`} className="booking spot">
                {b.course?.image && <img src={b.course.image} alt="" width="240" height="135" loading="lazy" />}
                <div>
                  <StatusPill status={b.status} label={b.status_label} />
                  <h3>{b.course?.name}</h3>
                  <p className="muted">Booking {b.booking_id} · {fmtDate(b.created_at)}</p>
                  {(b.start_date || b.end_date) && <p><Icon name="calendar" size={16} /> {fmtDate(b.start_date)} – {fmtDate(b.end_date)}</p>}
                </div>
                <Icon name="arrow" size={20} className="booking__go" />
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

export function MyCourse() {
  const { id } = useParams();
  useSeo({ title: 'Booking details', path: `mycourses/${id}`, noindex: true });
  const [b, setB] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => api(`/me/bookings/${id}`).then((j) => setB(j.booking)).catch((x) => setErr(x.message)), [id]);
  useEffect(() => { load(); }, [load]);

  const cancel = async () => {
    if (!window.confirm('Cancel this booking? If you paid the token fee online, our team will contact you about it.')) return;
    setBusy(true);
    try { const j = await api(`/me/bookings/${id}/cancel`, { method: 'POST' }); setB(j.booking); } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };

  if (err && !b) return <section className="sec"><div className="container"><AccountNav /><div className="alert alert--error">{err}</div></div></section>;
  if (!b) return <section className="sec"><div className="container muted">Loading...</div></section>;
  return (
    <>
      <PageHero title={b.course?.name || 'Booking'} lead={`Booking ${b.booking_id}`} crumbs={[['My Courses', '/mycourses']]} variant={4} />
      <section className="sec">
        <div className="container course">
          <div className="course__main">
            <AccountNav />
            {err && <div className="alert alert--error">{err}</div>}
            <dl className="info info--wide">
              <div><dt>Status</dt><dd><StatusPill status={b.status} label={b.status_label} /></dd></div>
              <div><dt>Batch start</dt><dd>{fmtDate(b.start_date)}</dd></div>
              <div><dt>Batch end</dt><dd>{fmtDate(b.end_date)}</dd></div>
              <div><dt>Timing</dt><dd>{b.course?.timing}</dd></div>
              <div><dt>Token fee</dt><dd>{rupees(b.token_amount)}</dd></div>
              {b.total_price !== null && <div><dt>Course fee</dt><dd>{rupees(b.total_price)}</dd></div>}
              <div><dt>Payment</dt><dd>{b.payment}</dd></div>
              <div><dt>Booked on</dt><dd>{fmtDate(b.created_at)}</dd></div>
            </dl>
            {b.note && <p className="note"><strong>Note from the institute:</strong> {b.note}</p>}

            <h2>Course materials</h2>
            {b.materials_locked ? (
              <p className="muted">PDF notes and videos open here once the institute confirms your booking.</p>
            ) : b.materials.length === 0 ? (
              <p className="muted">No materials have been added for this course yet.</p>
            ) : (
              <ul className="materials">
                {b.materials.map((m) => (
                  <li key={m.id}>
                    <Icon name={m.type === 'video' ? 'play' : 'mail'} size={18} />
                    <span>{m.title}</span>
                    <a className="btn btn--line btn--sm" href={m.url} target="_blank" rel="noopener noreferrer"><span>{m.type === 'video' ? 'Watch' : 'Open'}</span></a>
                  </li>
                ))}
              </ul>
            )}

            <h2>Certificate</h2>
            {b.has_certificate ? (
              <p className="row-act">
                <a className="btn btn--blue" href={`/api/me/bookings/${b.id}/certificate`} target="_blank" rel="noopener noreferrer"><span><Icon name="award" size={18} /> View certificate</span></a>
                <a className="link-arrow" href={`/api/me/bookings/${b.id}/certificate?download=1`}>Download <Icon name="arrow" size={16} /></a>
              </p>
            ) : <p className="muted">Your certificate will appear here after you complete the course.</p>}
          </div>
          <aside className="course__side">
            <div className="panel">
              <h3>Need help?</h3>
              <p className="muted">Questions about your batch or fees? Call or WhatsApp us.</p>
              <div className="side-contact">{SITE.phones.map((p) => <a key={p.tel} href={`tel:${p.tel}`}><Icon name="phone" size={18} /> {p.label}</a>)}</div>
              {b.status === 0 && (<><hr /><button type="button" className="btn btn--line btn--block" onClick={cancel} disabled={busy}><span>Cancel booking</span></button></>)}
              {b.course && <><hr /><Link className="link-arrow" to={`/courses/${b.course.slug}`}>View course page <Icon name="arrow" size={16} /></Link></>}
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}

export function Account() {
  useSeo({ title: 'My Profile', path: 'account', noindex: true });
  const { reload } = useData();
  const [v, setV] = useState(null);
  const [photo, setPhoto] = useState(null);
  const [errors, setErrors] = useState({});
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);
  const set = useState(() => (k, val) => setV((o) => ({ ...o, [k]: val })))[0];
  useEffect(() => {
    api('/me').then((j) => setV({ ...j.student, country_id: String(j.student.country_id || ''), state_id: String(j.student.state_id || ''), city_id: String(j.student.city_id || '') }))
      .catch((x) => setMsg({ type: 'error', text: x.message }));
  }, []);

  const save = async (e) => {
    e.preventDefault();
    setBusy(true); setErrors({}); setMsg({ type: '', text: '' });
    try {
      const j = await api('/me', { method: 'POST', form: { ...v, photo } });
      setV({ ...j.student, country_id: String(j.student.country_id), state_id: String(j.student.state_id), city_id: String(j.student.city_id) });
      setPhoto(null);
      reload(); // refresh the name and photo shown in the header
      setMsg({ type: 'ok', text: 'Profile updated.' });
    } catch (x) { setErrors(x.errors || {}); setMsg({ type: 'error', text: x.message }); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHero title="My Profile" lead="Keep your contact details up to date so we can reach you about your batch." variant={2} />
      <section className="sec">
        <div className="container">
          <AccountNav />
          {!v ? <p className="muted">Loading...</p> : (
            <form className="panel form profile" onSubmit={save} noValidate>
              <div className="profile__head">
                <div className="avatar">{v.photo ? <img src={v.photo} alt="" width="88" height="88" /> : <span>{v.name[0]}</span>}</div>
                <div>
                  <strong>{v.name}</strong>
                  <span className="muted">{v.mobile} · {v.email}</span>
                  <label className="link-btn file-btn">Change photo<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setPhoto(e.target.files[0] || null)} hidden /></label>
                  {photo && <span className="muted">Selected: {photo.name}</span>}
                  {errors.photo && <span className="field__err">{errors.photo}</span>}
                </div>
              </div>
              {msg.text && <div className={`alert alert--${msg.type === 'ok' ? 'ok' : 'error'}`} role="status">{msg.text}</div>}
              <ProfileFields v={v} set={set} errors={errors} />
              <p className="muted">To change your mobile number or email, please call us on {SITE.phones[0].label}.</p>
              <button className="btn btn--saffron" disabled={busy}><span>{busy ? 'Saving...' : 'Save profile'}</span></button>
            </form>
          )}
        </div>
      </section>
    </>
  );
}
