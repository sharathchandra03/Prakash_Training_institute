import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../lib/api';
import { ImageField } from '../media';
import { Field, Notice, fmt, useApi } from '../ui';
// The editor is a large download, so it only loads when an article is opened.
const BlogEditor = lazy(() => import('../BlogEditor'));
const slugify = (t) => t.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 90);
const toLocal = (d) => (d ? String(d).replace(' ', 'T').slice(0, 16) : '');
function State({ p }) {
  if (!p.status) return <span className="pill pill--off">Draft</span>;
  if (p.published_at && new Date(String(p.published_at).replace(' ', 'T')) > new Date()) return <span className="pill pill--pending">Scheduled</span>;
  return <span className="pill pill--ok">Published</span>;
}
export function Posts() {
  const { data, error, reload } = useApi('/admin/posts');
  const [q, setQ] = useState('');
  const [msg, setMsg] = useState(null);
  const remove = async (p) => {
    if (!window.confirm(`Delete "${p.title}"? This cannot be undone.`)) return;
    try { await api(`/admin/posts/${p.id}`, { method: 'DELETE' }); reload(); } catch (x) { setMsg({ type: 'err', text: x.message }); }
  };
  const items = (data?.items || []).filter((p) => p.title.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <div className="ahead"><h1>Blog articles</h1><Link className="abtn abtn--primary" to="/admin/posts/new">+ Write new article</Link></div>
      <Notice msg={msg} />
      {error && <div className="an an--err">{error}</div>}
      <div className="asearch"><input type="search" placeholder="Search articles" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search articles" /></div>
      {data && items.length === 0 && <p className="muted">{q ? 'No article matches your search.' : 'No articles yet. Press “Write new article” to start.'}</p>}
      {items.length > 0 && (
        <div className="atable-wrap">
          <table className="atable">
            <thead><tr><th>Title</th><th>Status</th><th>Date</th><th /></tr></thead>
            <tbody>
              {items.map((p) => (
                <tr key={p.id}>
                  <td><Link to={`/admin/posts/${p.id}`}><strong>{p.title}</strong></Link><div className="muted small">/blog/{p.slug}</div></td>
                  <td><State p={p} /></td>
                  <td className="small">{fmt(p.published_at || p.updated_at)}</td>
                  <td>
                    <span className="arow-btns" style={{ margin: 0 }}>
                      <Link className="abtn abtn--sm" to={`/admin/posts/${p.id}`}>Edit</Link>
                      {p.status === 1 && <a className="abtn abtn--sm abtn--ghost" href={`/blog/${p.slug}`} target="_blank" rel="noopener noreferrer">View ↗</a>}
                      <button className="abtn abtn--sm abtn--danger" onClick={() => remove(p)}>Delete</button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
const EMPTY = { title: '', slug: '', excerpt: '', body: '', cover: '', author: 'Prakash Vishwakarma', seo_title: '', seo_description: '', status: 0, published_at: '' };
export function PostEdit() {
  const { id } = useParams();
  const isNew = !id || id === 'new';
  const navigate = useNavigate();
  const { data, error } = useApi(isNew ? '/admin/content' : `/admin/posts/${id}`, [id]);
  const [v, setV] = useState(null);
  const [saved, setSaved] = useState('');
  const [errs, setErrs] = useState({});
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const slugTouched = useRef(false);
  useEffect(() => {
    if (isNew) { setV({ ...EMPTY }); setSaved(JSON.stringify(EMPTY)); slugTouched.current = false; return; }
    if (data?.post) {
      const p = data.post;
      const next = { title: p.title, slug: p.slug, excerpt: p.excerpt || '', body: p.body || '', cover: p.cover || '', author: p.author || '', seo_title: p.seo_title || '', seo_description: p.seo_description || '', status: p.status, published_at: toLocal(p.published_at) };
      setV(next); setSaved(JSON.stringify(next)); slugTouched.current = true;
    }
  }, [data, isNew]);
  const dirty = v && JSON.stringify(v) !== saved;
  useEffect(() => {
    const warn = (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  if (error) return <div className="an an--err">{error}</div>;
  if (!v) return <p className="muted">Loading…</p>;
  const set = (k) => (e) => setV((o) => ({ ...o, [k]: e.target.value }));
  const save = async (status) => {
    setBusy(true); setMsg(null); setErrs({});
    const form = { ...v, status, published_at: v.published_at ? v.published_at.replace('T', ' ') : '' };
    try {
      const j = await api(isNew ? '/admin/posts' : `/admin/posts/${id}`, { method: 'POST', body: form });
      const next = { ...v, status, slug: j.slug };
      setV(next); setSaved(JSON.stringify(next));
      setMsg({ type: 'ok', text: status ? 'Published. The article is live on the website.' : 'Saved as a draft. Visitors cannot see it yet.' });
      if (isNew) navigate(`/admin/posts/${j.id}`, { replace: true });
    } catch (x) { setErrs(x.errors || {}); setMsg({ type: 'err', text: x.message }); } finally { setBusy(false); }
  };
  const live = Number(v.status) === 1;
  return (
    <>
      <p className="small"><Link to="/admin/posts">← All articles</Link></p>
      <div className="ahead"><h1>{isNew ? 'New article' : 'Edit article'}</h1>{live && !isNew && <a className="abtn abtn--ghost abtn--sm" href={`/blog/${v.slug}`} target="_blank" rel="noopener noreferrer">View on website ↗</a>}</div>
      <Notice msg={msg} />
      <div className="postform">
        <div>
          <input className="postform__title" placeholder="Article title" value={v.title} maxLength={200} aria-label="Article title"
            onChange={(e) => { const title = e.target.value; setV((o) => ({ ...o, title, slug: slugTouched.current ? o.slug : slugify(title) })); }} />
          {errs.title && <div className="af__error">{errs.title}</div>}
          <Suspense fallback={<p className="muted">Loading editor…</p>}>
            <BlogEditor key={isNew ? 'new' : id} value={v.body} onChange={(body) => setV((o) => ({ ...o, body }))} />
          </Suspense>
          {errs.body && <div className="af__error">{errs.body}</div>}
        </div>
        <aside className="postform__side">
          <section className="acard">
            <h2>Publish</h2>
            <p className="small muted">Status: <strong>{live ? 'Published' : 'Draft'}</strong>{dirty ? ' · unsaved changes' : ''}</p>
            <Field label="Publish date and time" hint="Leave empty to publish now. A future date schedules the article.">
              <input type="datetime-local" value={v.published_at} onChange={set('published_at')} />
            </Field>
            <div className="arow-btns">
              <button className="abtn abtn--primary" disabled={busy} onClick={() => save(1)}>{live ? 'Update article' : 'Publish'}</button>
              <button className="abtn abtn--ghost" disabled={busy} onClick={() => save(0)}>{live ? 'Unpublish (save as draft)' : 'Save draft'}</button>
            </div>
          </section>
          <section className="acard">
            <h2>Cover picture</h2>
            <ImageField value={v.cover} onChange={(cover) => setV((o) => ({ ...o, cover }))} hint="Shown on the blog page, at the top of the article and when shared on WhatsApp. Wide pictures (1200×630) look best." />
          </section>
          <section className="acard aform">
            <h2>Details</h2>
            <Field label="Short summary" hint="Shown on the blog page. Leave empty to use the first lines of the article."><textarea rows={3} maxLength={400} value={v.excerpt} onChange={set('excerpt')} /></Field>
            <Field label="Author"><input value={v.author} maxLength={80} onChange={set('author')} /></Field>
            <Field label="Page address" hint={`prakash…/blog/${v.slug || 'your-title'}`}><input value={v.slug} maxLength={120} onChange={(e) => { slugTouched.current = true; setV((o) => ({ ...o, slug: slugify(e.target.value) })); }} /></Field>
          </section>
          <section className="acard aform">
            <h2>Google search</h2>
            <Field label="Search title" hint={`${(v.seo_title || v.title).length}/60 characters. Empty uses the article title.`}><input value={v.seo_title} maxLength={200} onChange={set('seo_title')} /></Field>
            <Field label="Search description" hint={`${v.seo_description.length}/160 characters. Empty uses the summary.`}><textarea rows={3} maxLength={320} value={v.seo_description} onChange={set('seo_description')} /></Field>
          </section>
        </aside>
      </div>
    </>
  );
}
