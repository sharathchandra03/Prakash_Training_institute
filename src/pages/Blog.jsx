import { useEffect, useState } from 'react';
import HeroBackdrop from '../components/HeroBackdrop';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import Icon from '../components/Icon';
import { CtaBand, PageHero } from '../components/Blocks';
import useSeo from '../hooks/useSeo';
import NotFound from './NotFound';
import { SITE } from '../data/site';
import { Button6 } from '../components/ui/button-6';
export const fmtDate = (d) => (d ? new Date(String(d).replace(' ', 'T')).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : '');
function PostCard({ p }) {
  return (
    <article className="pcard spot" data-reveal>
      <Link className="pcard__img" to={`/blog/${p.slug}`} tabIndex={-1} aria-hidden="true">
        {p.cover ? <img src={p.cover} alt="" width="640" height="360" loading="lazy" /> : <span className="pcard__ph"><Icon name="award" size={40} /></span>}
      </Link>
      <div className="pcard__body">
        <p className="pcard__meta">{fmtDate(p.published_at)}{p.author ? ` · ${p.author}` : ''}</p>
        <h2><Link to={`/blog/${p.slug}`}>{p.title}</Link></h2>
        {p.excerpt && <p>{p.excerpt}</p>}
        <Link className="link-arrow" to={`/blog/${p.slug}`}>Read article <Icon name="arrow" size={16} /></Link>
      </div>
    </article>
  );
}
export function Blog() {
  useSeo({ path: 'blog' });
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get('page')) || 1);
  const [state, setState] = useState({ items: [], total: 0, per: 9, loading: true });
  useEffect(() => {
    let live = true;
    setState((s) => ({ ...s, loading: true }));
    api(`/blog?page=${page}`).then((j) => live && setState({ ...j, loading: false })).catch(() => live && setState({ items: [], total: 0, per: 9, loading: false }));
    return () => { live = false; };
  }, [page]);
  const pages = Math.max(1, Math.ceil(state.total / state.per));
  return (
    <>
      <PageHero title="Blog" lead="Repair know-how, career advice and news from our training center." ghost="BLOG" variant={2} />
      <section className="sec">
        <div className="container">
          {state.loading && <p className="center muted">Loading articles…</p>}
          {!state.loading && state.items.length === 0 && <p className="center muted">New articles are coming soon.</p>}
          <div className="pgrid">{state.items.map((p) => <PostCard key={p.id} p={p} />)}</div>
          {pages > 1 && (
            <nav className="pager-pub" aria-label="Pages">
              <Button6 variant="line" disabled={page <= 1} onClick={() => setParams({ page: page - 1 })}>Newer</Button6>
              <span className="muted">Page {page} of {pages}</span>
              <Button6 variant="line" disabled={page >= pages} onClick={() => setParams({ page: page + 1 })}>Older</Button6>
            </nav>
          )}
        </div>
      </section>
    </>
  );
}
export function BlogPost() {
  const { slug } = useParams();
  const [state, setState] = useState({ loading: true, post: null, related: [] });
  useEffect(() => {
    let live = true;
    setState({ loading: true, post: null, related: [] });
    api(`/blog/${slug}`).then((j) => live && setState({ loading: false, post: j.post, related: j.related || [] })).catch(() => live && setState({ loading: false, post: null, related: [] }));
    return () => { live = false; };
  }, [slug]);
  const { post, related, loading } = state;
  useSeo({ title: post ? (post.seo_title || post.title) : 'Article', description: post ? (post.seo_description || post.excerpt) : '', path: `blog/${slug}`, noindex: !loading && !post });
  if (loading) return <section className="sec"><div className="container center muted" style={{ paddingTop: 120 }}>Loading…</div></section>;
  if (!post) return <NotFound />;
  const share = `https://wa.me/?text=${encodeURIComponent(`${post.title} ${window.location.href}`)}`;
  return (
    <>
      <article>
        <header className="phero post-hero">
          <HeroBackdrop />
          <div className="container phero__in post-hero__in">
            <nav className="crumbs" aria-label="Breadcrumb">
              <Link to="/">Home</Link><span className="crumbs__sep">/</span><Link to="/blog">Blog</Link>
            </nav>
            <h1>{post.title}</h1>
            <p className="post-meta">{fmtDate(post.published_at)}{post.author ? ` · ${post.author}` : ''} · {post.minutes} min read</p>
          </div>
        </header>
        <div className="container post">
          {post.cover && <img className="post__cover" src={post.cover} alt="" width="1200" height="630" />}
          <div className="blog-prose" dangerouslySetInnerHTML={{ __html: post.body }} />
          <footer className="post__foot">
            <Button6 variant="line" href={share} target="_blank" rel="noopener noreferrer"><Icon name="whatsapp" size={16} /> Share on WhatsApp</Button6>
            <Button6 variant="saffron" to="/enquire">Enroll now <Icon name="arrow" size={16} /></Button6>
          </footer>
        </div>
      </article>
      {related.length > 0 && (
        <section className="sec sec--tint">
          <div className="container">
            <header className="head"><h2>More articles</h2></header>
            <div className="pgrid">{related.map((p) => <PostCard key={p.id} p={p} />)}</div>
          </div>
        </section>
      )}
      <CtaBand />
    </>
  );
}
