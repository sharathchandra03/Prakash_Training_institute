import { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { api, setCsrf } from '../lib/api';
import { Field, Notice } from './ui';
import { Dashboard } from './pages/Dashboard';
import { CourseEdit, Courses } from './pages/Courses';
import { Trainers } from './pages/Trainers';
import { ContentEdit, ContentList } from './pages/Content';
import { PostEdit, Posts } from './pages/Posts';
import { Media } from './media';
import { Enquiries, Messages } from './pages/Inbox';
import { Pages, Password } from './pages/Settings';
import { Settings } from './pages/SiteSettings';
import { OPTIONS } from '../data/site';
import './admin.css';

const NAV = [
  ['Dashboard', '/admin', true], ['Blog articles', '/admin/posts'], ['Website content', '/admin/content'], ['Pictures', '/admin/media'],
  ['Courses', '/admin/courses'], ['Trainers', '/admin/trainers'], ['Enquiries', '/admin/enquiries'], ['Messages', '/admin/messages'],
  ['Policy pages', '/admin/pages'], ['Site settings', '/admin/settings'],
];

function Login({ onLogin, expired }) {
  const [v, setV] = useState({ email: '', password: '' });
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setMsg(null);
    try { const j = await api('/admin/login', { method: 'POST', body: v }); onLogin(j.admin); } catch (x) { setMsg({ type: 'err', text: x.message }); } finally { setBusy(false); }
  };
  return (
    <div className="alogin">
      <form className="acard alogin__card" onSubmit={submit}>
        <img src={OPTIONS.logo} alt="Prakash Training Institute" width="220" height="55" />
        <h1>{expired ? 'Please log in again' : 'Admin login'}</h1>
        {expired && <p className="muted small">Your session ended for safety. Everything you were editing is still on the page behind this box. Log in, then press Save again.</p>}
        <Notice msg={msg} />
        <Field label="Email"><input type="email" autoComplete="username" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} required autoFocus /></Field>
        <Field label="Password"><input type="password" autoComplete="current-password" value={v.password} onChange={(e) => setV({ ...v, password: e.target.value })} required /></Field>
        <button className="abtn abtn--primary abtn--block" disabled={busy}>{busy ? 'Logging in...' : 'Log in'}</button>
        <p className="muted small">Forgot the password? Open <code>/api/install.php</code> and set a new one with the database password.</p>
        {!expired && <Link className="small" to="/">← Back to website</Link>}
      </form>
    </div>
  );
}

export default function AdminApp() {
  const [admin, setAdmin] = useState(undefined);
  const [open, setOpen] = useState(false);
  const [ended, setEnded] = useState(false);
  const navigate = useNavigate();
  useEffect(() => {
    document.title = 'Admin · Prakash Training Institute';
    let robots = document.querySelector('meta[name="robots"]');
    if (!robots) { robots = document.createElement('meta'); robots.name = 'robots'; document.head.appendChild(robots); }
    robots.content = 'noindex';
    api('/admin/me').then((j) => { setCsrf(j.csrf); setAdmin(j.admin); }).catch(() => setAdmin(null));
  }, []);
  useEffect(() => {
    const on = () => setEnded(true);
    window.addEventListener('admin-session-ended', on);
    return () => window.removeEventListener('admin-session-ended', on);
  }, []);
  if (admin === undefined) return <div className="adm adm--loading">Loading…</div>;
  if (!admin) return <div className="adm"><Login onLogin={setAdmin} /></div>;

  const logout = async () => {
    try { await api('/admin/logout', { method: 'POST' }); } catch { /* ignore */ }
    setEnded(false); setAdmin(null); navigate('/admin');
  };

  return (
    <div className={`adm${open ? ' adm--nav' : ''}`}>
      {ended && <div className="modal" role="dialog" aria-modal="true"><Login expired onLogin={(a) => { setAdmin(a); setEnded(false); }} /></div>}
      <aside className="aside">
        <Link to="/admin" className="aside__brand"><img src={OPTIONS.logo} alt="Prakash Training Institute" width="184" height="46" /></Link>
        <nav onClick={() => setOpen(false)}>
          {NAV.map(([l, to, end]) => <NavLink key={to} to={to} end={end}>{l}</NavLink>)}
        </nav>
        <div className="aside__foot">
          <span className="small">{admin.email}</span>
          <Link to="/admin/password" className="small">Change password</Link>
          <button className="abtn abtn--ghost abtn--sm" onClick={logout}>Log out</button>
          <a href="/" target="_blank" rel="noopener noreferrer" className="small">Open website ↗</a>
        </div>
      </aside>
      <div className="amain">
        <header className="atop">
          <button className="abtn abtn--ghost abtn--sm atop__menu" onClick={() => setOpen((o) => !o)} aria-label="Menu">☰ Menu</button>
          <span className="atop__title">Prakash Training Institute · Admin</span>
        </header>
        <main className="apage">
          <Routes>
            <Route index element={<Dashboard />} />
            <Route path="enquiries" element={<Enquiries />} />
            <Route path="messages" element={<Messages />} />
            <Route path="posts" element={<Posts />} />
            <Route path="posts/new" element={<PostEdit />} />
            <Route path="posts/:id" element={<PostEdit />} />
            <Route path="content" element={<ContentList />} />
            <Route path="content/:key" element={<ContentEdit />} />
            <Route path="media" element={<Media />} />
            <Route path="courses" element={<Courses />} />
            <Route path="courses/new" element={<CourseEdit />} />
            <Route path="courses/:id" element={<CourseEdit />} />
            <Route path="trainers" element={<Trainers />} />
            <Route path="pages" element={<Pages />} />
            <Route path="settings" element={<Settings />} />
            <Route path="password" element={<Password />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}
