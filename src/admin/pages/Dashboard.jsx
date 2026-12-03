import { Link } from 'react-router-dom';
import { Pill, fmt, useApi } from '../ui';

export function Dashboard() {
  const { data: d, error } = useApi('/admin/dashboard');
  if (error) return <div className="an an--err">{error}</div>;
  if (!d) return <p className="muted">Loading…</p>;
  const tiles = [
    ['New enquiries', d.enquiries_open, '/admin/enquiries?status=0', 'warn'],
    ['Bookings waiting', d.bookings.waiting, '/admin/bookings?status=0', 'warn'],
    ['Confirmed bookings', d.bookings.confirmed, '/admin/bookings?status=1'],
    ['Students', d.students, '/admin/students'],
    ['Unread messages', d.messages_open, '/admin/messages?status=0'],
    ['Active courses', d.courses, '/admin/courses'],
  ];
  return (
    <>
      <h1>Dashboard</h1>
      <p className="muted">Payments: <strong>{d.payments_mode === 'razorpay' ? 'online token fee with Razorpay' : 'students pay the token fee at the centre'}</strong>. Change this in <code>/api/install.php</code>.</p>
      <div className="tiles">
        {tiles.map(([l, n, to, tone]) => (
          <Link key={l} to={to} className={`tile${tone && n > 0 ? ' tile--' + tone : ''}`}><strong>{n}</strong><span>{l}</span></Link>
        ))}
      </div>
      <div className="agrid2">
        <section className="acard">
          <div className="acard__head"><h2>Latest enquiries</h2><Link to="/admin/enquiries?status=0">All</Link></div>
          {d.latest_enquiries.length === 0 ? <p className="muted">No open enquiries.</p> : (
            <ul className="alist">
              {d.latest_enquiries.map((e) => (
                <li key={e.id}>
                  <strong>{e.name}</strong> <a href={`tel:${e.mobile_no}`}>{e.mobile_no}</a>
                  <span className="muted small"> · {e.course || 'No course chosen'} · {fmt(e.created_at)}</span>
                  <div className="small">{e.comments}</div>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="acard">
          <div className="acard__head"><h2>Latest bookings</h2><Link to="/admin/bookings">All</Link></div>
          {d.latest_bookings.length === 0 ? <p className="muted">No bookings yet.</p> : (
            <ul className="alist">
              {d.latest_bookings.map((b) => (
                <li key={b.id}>
                  <Link to={`/admin/bookings/${b.id}`}><strong>{b.booking_id}</strong></Link> <Pill status={Number(b.status)} />
                  <div className="small">{b.student} · {b.course} · {fmt(b.created_at)}</div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
