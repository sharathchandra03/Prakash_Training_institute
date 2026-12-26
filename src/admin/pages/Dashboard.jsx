import { Link } from 'react-router-dom';
import { fmt, useApi } from '../ui';
export function Dashboard() {
  const { data: d, error } = useApi('/admin/dashboard');
  if (error) return <div className="an an--err">{error}</div>;
  if (!d) return <p className="muted">Loading…</p>;
  const tiles = [
    ['New enquiries', d.enquiries_open, '/admin/enquiries?status=0', 'warn'],
    ['Unread messages', d.messages_open, '/admin/messages?status=0', 'warn'],
    ['Published articles', d.posts, '/admin/posts'],
    ['Draft articles', d.drafts, '/admin/posts'],
    ['Active courses', d.courses, '/admin/courses'],
  ];
  return (
    <>
      <h1>Dashboard</h1>
      <div className="tiles">
        {tiles.map(([l, n, to, tone]) => (
          <Link key={l} to={to} className={`tile${tone && n > 0 ? ' tile--' + tone : ''}`}><strong>{n}</strong><span>{l}</span></Link>
        ))}
      </div>
      <div className="agrid2">
        <section className="acard">
          <h2>What would you like to do?</h2>
          <ul className="alist">
            <li><Link to="/admin/posts/new"><strong>Write a blog article</strong></Link><div className="small muted">Headings, sizes, colours, pictures, tables and sections.</div></li>
            <li><Link to="/admin/content"><strong>Edit website text and pictures</strong></Link><div className="small muted">Home page, About, Founder photo, phone numbers, FAQs and more.</div></li>
            <li><Link to="/admin/media"><strong>Upload pictures</strong></Link><div className="small muted">One library for the website and the blog.</div></li>
            <li><Link to="/admin/courses"><strong>Edit courses</strong></Link><div className="small muted">Names, timings, descriptions, buttons and course photos.</div></li>
          </ul>
        </section>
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
      </div>
    </>
  );
}
