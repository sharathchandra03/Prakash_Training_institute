import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../lib/api';
import { Notice, Pager, fmt, useApi } from '../ui';

/** Shared list with search, status filter, multi-select and bulk actions. */
function InboxList({ kind, title, intro, statusLabels, render }) {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') ?? '0';
  const q = params.get('q') ?? '';
  const page = Number(params.get('page') || 1);
  const [search, setSearch] = useState(q);
  const [sel, setSel] = useState([]);
  const [msg, setMsg] = useState(null);
  const path = `/admin/${kind}?status=${status}&q=${encodeURIComponent(q)}&page=${page}&per=25`;
  const { data, error, reload } = useApi(path, [path]);
  useEffect(() => setSel([]), [path]);
  const setP = (o) => setParams({ status, q, page: '1', ...o });

  const bulk = async (action, body) => {
    if (!sel.length) return;
    if (action === 'delete' && !window.confirm(`Delete ${sel.length} item(s)? This cannot be undone.`)) return;
    try {
      const j = await api(`/admin/${kind}/${action}`, { method: 'POST', body: { ids: sel, ...body } });
      setMsg({ type: 'ok', text: `${j.updated ?? j.deleted} item(s) ${action === 'delete' ? 'deleted' : 'updated'}.` });
      reload();
    } catch (x) { setMsg({ type: 'err', text: x.message }); }
  };
  const items = data?.items || [];
  const allOn = items.length > 0 && items.every((i) => sel.includes(i.id));

  return (
    <>
      <h1>{title}</h1>
      <p className="muted">{intro}</p>
      <div className="atools">
        <div className="seg">
          {[['0', statusLabels[0]], ['1', statusLabels[1]], ['', 'All']].map(([v, l]) => (
            <button key={l} className={status === v ? 'on' : ''} onClick={() => setP({ status: v })}>{l}</button>
          ))}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); setP({ q: search }); }} className="asearch">
          <input type="search" placeholder="Search name, phone, text…" value={search} onChange={(e) => setSearch(e.target.value)} />
          <button className="abtn abtn--ghost">Search</button>
        </form>
      </div>
      <Notice msg={msg} />
      {error && <div className="an an--err">{error}</div>}
      <div className="abulk">
        <label><input type="checkbox" checked={allOn} onChange={() => setSel(allOn ? [] : items.map((i) => i.id))} /> Select all on this page</label>
        <span className="muted small">{sel.length} selected</span>
        <button className="abtn abtn--sm" disabled={!sel.length} onClick={() => bulk('status', { status: 1 })}>Mark as {statusLabels[1].toLowerCase()}</button>
        <button className="abtn abtn--sm abtn--ghost" disabled={!sel.length} onClick={() => bulk('status', { status: 0 })}>Mark as {statusLabels[0].toLowerCase()}</button>
        <button className="abtn abtn--sm abtn--danger" disabled={!sel.length} onClick={() => bulk('delete')}>Delete</button>
      </div>
      {!data && !error && <p className="muted">Loading…</p>}
      {data && items.length === 0 && <p className="muted">Nothing here.</p>}
      <ul className="inbox">
        {items.map((it) => (
          <li key={it.id} className={Number(it.status) === 0 ? 'is-new' : ''}>
            <input type="checkbox" aria-label="Select" checked={sel.includes(it.id)} onChange={() => setSel((s) => (s.includes(it.id) ? s.filter((x) => x !== it.id) : [...s, it.id]))} />
            <div>{render(it)}<span className="muted small">{fmt(it.created_at)}</span></div>
          </li>
        ))}
      </ul>
      {data && <Pager page={data.page} per={data.per} total={data.total} onPage={(p) => setParams({ status, q, page: String(p) })} />}
    </>
  );
}

export function Enquiries() {
  return (
    <InboxList kind="enquiries" title="Enquiries" statusLabels={['Pending', 'Done']}
      intro="Call-back and enrollment requests from the website. Call the student, then mark the enquiry as done."
      render={(e) => (
        <>
          <strong>{e.name}</strong> · <a href={`tel:${e.mobile}`}>{e.mobile}</a>
          {e.mobile && <> · <a href={`https://wa.me/91${String(e.mobile).slice(-10)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a></>}
          <div className="small">{e.course || 'No course chosen'}</div>
          <p className="inbox__text">{e.comments}</p>
        </>
      )} />
  );
}

export function Messages() {
  return (
    <InboxList kind="messages" title="Messages" statusLabels={['Unread', 'Read']}
      intro="Messages from the Contact Us form. Many older ones are spam; select them and delete."
      render={(m) => (
        <>
          <strong>{m.name}</strong> · <a href={`mailto:${m.email}`}>{m.email}</a>{m.phone && <> · <a href={`tel:${m.phone}`}>{m.phone}</a></>}
          <div className="small">{m.subject}</div>
          <p className="inbox__text">{m.message}</p>
        </>
      )} />
  );
}
