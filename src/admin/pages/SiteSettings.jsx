import { useEffect, useMemo, useState } from 'react';
import { api } from '../../lib/api';
import { useData } from '../../lib/data';
import { currentContent } from '../../data/overrides';
import { ImageField } from '../media';
import { Field, Notice, useApi } from '../ui';
/**
 * Everything that changes now and then and should not need a developer: phone numbers, address, social links,
 * timings, logo, announcement bar, WhatsApp button, menu, Google search texts, numbers and tracking.
 */
const SEO_LABELS = {
  '': 'Home page', courses: 'Courses page', 'about-us': 'About us', 'dr-prakash-vishwakarma': 'Founder page', gallery: 'Gallery',
  blog: 'Blog page', contactus: 'Contact page', enquire: 'Enroll page', 'terms-conditions': 'Terms & Conditions', 'privacy-policy': 'Privacy Policy', 'cookie-policy': 'Cookie Policy',
};
const SOCIAL = [['facebook', 'Facebook page'], ['instagram', 'Instagram profile'], ['youtube', 'YouTube channel'], ['linkedin', 'LinkedIn page'], ['x', 'X (Twitter) profile']];
const digits = (s) => String(s).replace(/\D/g, '');
/** From what the owner types ("+91 99454 99971" or "9945499971") work out the dialling and WhatsApp numbers. */
function phoneParts(label) {
  const d = digits(label);
  const tel = label.trim().startsWith('+') ? `+${d}` : d.length === 10 ? `+91${d}` : `+${d}`;
  return { label, tel, wa: tel.replace('+', '') };
}
const phoneOk = (label) => { const n = digits(label).length; return n >= 10 && n <= 15; };
const urlOk = (v) => v === '' || /^https:\/\/\S+$/.test(v);
const snap = (o) => JSON.stringify(o);
function Section({ id, title, help, children }) {
  return (
    <section className="acard sset" id={id}>
      <h2>{title}</h2>
      {help && <p className="muted small">{help}</p>}
      <div className="aform">{children}</div>
    </section>
  );
}
function Check({ label, checked, onChange, hint }) {
  return (
    <label className="af af--check">
      <span className="af__label"><input type="checkbox" checked={!!checked} onChange={(e) => onChange(e.target.checked)} /> {label}</span>
      {hint && <span className="af__hint">{hint}</span>}
    </label>
  );
}
const Count = ({ v, max }) => <span className={String(v).length > max ? 'af__error' : 'af__hint'}>{String(v).length}/{max} characters</span>;
export function Settings() {
  const { reload } = useData();
  const { data: sdata, error } = useApi('/admin/settings');
  const initial = useMemo(() => {
    const site = currentContent('SITE');
    delete site.url;
    return { site, options: currentContent('OPTIONS'), menu: currentContent('MENU'), seo: currentContent('SEO_EDIT') };
  }, []);
  const [v, setV] = useState(initial);
  const [base, setBase] = useState(snap(initial));
  const [sc, setSc] = useState(null);
  const [scBase, setScBase] = useState('');
  const [msg, setMsg] = useState(null);
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (sdata) { setSc(sdata.settings); setScBase(snap(sdata.settings)); } }, [sdata]);
  const dirty = snap(v) !== base || (sc && snap(sc) !== scBase);
  useEffect(() => {
    const warn = (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  if (error) return <div className="an an--err">{error}</div>;
  if (!sc) return <p className="muted">Loading…</p>;
  const { site, options, menu, seo } = v;
  const setSite = (k, x) => setV((o) => ({ ...o, site: { ...o.site, [k]: x } }));
  const setOpt = (k, x) => setV((o) => ({ ...o, options: { ...o.options, [k]: x } }));
  const setNested = (group, k, x) => setV((o) => ({ ...o, options: { ...o.options, [group]: { ...o.options[group], [k]: x } } }));
  const setSc1 = (k) => (e) => setSc((o) => ({ ...o, [k]: e.target.value }));
  const phones = site.phones;
  const setPhone = (i, label) => setSite('phones', phones.map((p, j) => (j === i ? phoneParts(label) : p)));
  const movePhone = (i, d) => { const a = [...phones]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; setSite('phones', a); };
  const timings = site.classTimings || [];
  const validate = () => {
    const e = {};
    phones.forEach((p, i) => { if (!phoneOk(p.label)) e[`phone${i}`] = 'Enter a phone number with 10 to 15 digits.'; });
    if (!phones.length) e.phones = 'Keep at least one phone number.';
    SOCIAL.forEach(([k]) => { if (!urlOk(site.social[k] || '')) e[`social_${k}`] = 'The link must start with https://'; });
    if (options.whatsapp.number && !/^\d{10,15}$/.test(options.whatsapp.number)) e.wa = 'Digits only, with country code, for example 919945499971.';
    if (site.mapEmbed && !/^https:\/\/www\.google\.com\/maps\//.test(site.mapEmbed)) e.map = 'Paste the Google Maps embed code or its link (it starts with https://www.google.com/maps/).';
    if (site.mapLink && !/^https:\/\//.test(site.mapLink)) e.mapLink = 'The link must start with https://';
    if (options.announcement.link && !/^(https?:\/\/|\/)/.test(options.announcement.link)) e.noteLink = 'Use a full link (https://…) or a page of this site such as /enquire.';
    if (sc.google_reviews_url && !/^https:\/\//.test(sc.google_reviews_url)) e.google_reviews_url = 'The link must start with https://';
    return e;
  };
  const save = async () => {
    const e = validate();
    setErrs(e);
    if (Object.keys(e).length) { setMsg({ type: 'err', text: 'Please fix the highlighted fields.' }); return; }
    setBusy(true); setMsg(null);
    try {
      const cur = snap(v);
      const was = JSON.parse(base);
      const jobs = [['SITE', v.site, was.site], ['OPTIONS', v.options, was.options], ['MENU', v.menu, was.menu], ['SEO_EDIT', v.seo, was.seo]];
      for (const [key, val, old] of jobs) if (snap(val) !== snap(old)) await api(`/admin/content/${key}`, { method: 'POST', body: { value: val } });
      if (snap(sc) !== scBase) await api('/admin/settings', { method: 'POST', body: sc });
      await reload();
      setBase(cur); setScBase(snap(sc));
      setMsg({ type: 'ok', text: 'Saved. The website now shows your changes.' });
    } catch (x) { setErrs(x.errors || {}); setMsg({ type: 'err', text: x.message }); } finally { setBusy(false); }
  };
  const embed = (raw) => {
    const m = raw.match(/src="([^"]+)"/);
    setSite('mapEmbed', (m ? m[1] : raw).trim());
  };
  const jump = [['contact', 'Contact'], ['social', 'Social links'], ['brand', 'Logo'], ['notice', 'Announcement'], ['whatsapp', 'WhatsApp'], ['menu', 'Menu'], ['numbers', 'Numbers & tracking'], ['seo', 'Google search']];
  return (
    <>
      <h1>Site settings</h1>
      <p className="muted">Change phone numbers, links, timings, logo and more here. Nothing needs a developer. Press <strong>Save changes</strong> at the bottom when you are done.</p>
      <nav className="sjump" aria-label="Sections">{jump.map(([id, l]) => <a key={id} href={`#${id}`} onClick={(e) => { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}>{l}</a>)}</nav>
      <Notice msg={msg} />
      <Section id="contact" title="Contact details" help="Shown in the top strip, footer, Contact page, course pages and the call buttons.">
        {phones.map((p, i) => (
          <Field key={i} label={`Phone number ${i + 1}${i === 0 ? ' (main number)' : ''}`} error={errs[`phone${i}`]} hint={phoneOk(p.label) ? `Calls go to ${p.tel}. WhatsApp uses ${p.wa}.` : undefined}>
            <div className="crow">
              <input value={p.label} onChange={(e) => setPhone(i, e.target.value)} placeholder="+91 99454 99971" inputMode="tel" />
              <span className="arow-btns" style={{ margin: 0 }}>
                <button type="button" className="abtn abtn--sm abtn--ghost" onClick={() => movePhone(i, -1)} disabled={i === 0} aria-label="Move up">↑</button>
                <button type="button" className="abtn abtn--sm abtn--ghost" onClick={() => movePhone(i, 1)} disabled={i === phones.length - 1} aria-label="Move down">↓</button>
                <button type="button" className="abtn abtn--sm abtn--danger" disabled={phones.length < 2} onClick={() => setSite('phones', phones.filter((_, j) => j !== i))}>Remove</button>
              </span>
            </div>
          </Field>
        ))}
        {errs.phones && <div className="af__error">{errs.phones}</div>}
        {phones.length < 4 && <button type="button" className="abtn abtn--sm abtn--ghost" onClick={() => setSite('phones', [...phones, phoneParts('')])}>+ Add phone number</button>}
        <div className="arow">
          <Field label="Public email" error={errs.contact_email} hint="Shown on the website."><input type="email" value={sc.contact_email || ''} onChange={setSc1('contact_email')} maxLength={160} /></Field>
          <Field label="Send enquiry alerts to" error={errs.notify_email} hint="New enquiries and messages are emailed here. Empty uses the address chosen at setup."><input type="email" value={sc.notify_email || ''} onChange={setSc1('notify_email')} maxLength={160} /></Field>
        </div>
        <Field label="Full address" hint="Shown in the footer and on the Contact page."><textarea rows={3} value={site.address} onChange={(e) => setSite('address', e.target.value)} /></Field>
        <Field label="Short location" hint="Shown in the top strip, for example Indiranagar, Bengaluru."><input value={site.shortAddress || ''} onChange={(e) => setSite('shortAddress', e.target.value)} maxLength={60} /></Field>
        <Field label="Google Maps link (button “Location on Map”)" error={errs.mapLink}><input value={site.mapLink || ''} onChange={(e) => setSite('mapLink', e.target.value)} placeholder="https://maps.google.com/?q=…" /></Field>
        <Field label="Map on the Contact page" error={errs.map} hint="In Google Maps: Share > Embed a map > Copy HTML, then paste it here. The address is picked out for you.">
          <textarea rows={3} value={site.mapEmbed || ''} onChange={(e) => embed(e.target.value)} />
        </Field>
        <div className="af"><span className="af__label">Class timings (Contact page)</span>
          {timings.map((t, i) => (
            <div className="crow" key={i}>
              <input value={t} onChange={(e) => setSite('classTimings', timings.map((x, j) => (j === i ? e.target.value : x)))} aria-label={`Timing ${i + 1}`} />
              <button type="button" className="abtn abtn--sm abtn--danger" onClick={() => setSite('classTimings', timings.filter((_, j) => j !== i))}>Remove</button>
            </div>
          ))}
          <button type="button" className="abtn abtn--sm abtn--ghost" style={{ justifySelf: 'start' }} onClick={() => setSite('classTimings', [...timings, ''])}>+ Add line</button>
        </div>
      </Section>
      <Section id="social" title="Social media links" help="Paste the full link of each page. Leave a box empty to hide that icon everywhere.">
        {SOCIAL.map(([k, label]) => (
          <Field key={k} label={label} error={errs[`social_${k}`]}>
            <input value={site.social[k] || ''} onChange={(e) => setSite('social', { ...site.social, [k]: e.target.value.trim() })} placeholder="https://" />
          </Field>
        ))}
      </Section>
      <Section id="brand" title="Logo and header" help="The logo shows in the header, footer and admin login. The icon is the small picture in the browser tab.">
        <div className="arow">
          <ImageField label="Logo" value={options.logo} onChange={(x) => setOpt('logo', x || '/static/brand/logo.png')} hint="A wide picture on a transparent or dark background works best." />
          <ImageField label="Browser tab icon" value={options.favicon} onChange={(x) => setOpt('favicon', x || '/static/brand/logo.png')} hint="A square picture works best." />
        </div>
        <Check label="Show the top strip (address, phones, email, social icons) above the menu" checked={options.showTopBar} onChange={(x) => setOpt('showTopBar', x)} />
        <Field label="Big word in the footer"><input value={site.footerWord || ''} onChange={(e) => setSite('footerWord', e.target.value)} maxLength={30} /></Field>
      </Section>
      <Section id="notice" title="Announcement bar" help="A coloured line above the menu on every page, for example “New batch starts on 1 June”.">
        <Check label="Show the announcement bar" checked={options.announcement.show} onChange={(x) => setNested('announcement', 'show', x)} />
        <Field label="Message"><input value={options.announcement.text} onChange={(e) => setNested('announcement', 'text', e.target.value)} maxLength={160} /></Field>
        <div className="arow">
          <Field label="Link label (optional)"><input value={options.announcement.linkLabel} onChange={(e) => setNested('announcement', 'linkLabel', e.target.value)} maxLength={30} /></Field>
          <Field label="Link (optional)" error={errs.noteLink} hint="A page of this site such as /enquire, or a full link."><input value={options.announcement.link} onChange={(e) => setNested('announcement', 'link', e.target.value.trim())} /></Field>
        </div>
      </Section>
      <Section id="whatsapp" title="WhatsApp chat button" help="The green button at the bottom right of every page.">
        <Check label="Show the WhatsApp button" checked={options.whatsapp.show} onChange={(x) => setNested('whatsapp', 'show', x)} />
        <Field label="WhatsApp number" error={errs.wa} hint="Country code and digits only, e.g. 919945499971. Empty uses your first phone number.">
          <input value={options.whatsapp.number} onChange={(e) => setNested('whatsapp', 'number', e.target.value.replace(/\D/g, ''))} inputMode="numeric" maxLength={15} />
        </Field>
        <Field label="First message the visitor sends"><textarea rows={2} value={options.whatsapp.message} onChange={(e) => setNested('whatsapp', 'message', e.target.value)} maxLength={300} /></Field>
      </Section>
      <Section id="menu" title="Menu" help="Rename the menu items or hide the ones you do not need. The footer links stay as they are.">
        {menu.map((m, i) => (
          <div className="crow crow--menu" key={m.to}>
            <input value={m.label} onChange={(e) => setV((o) => ({ ...o, menu: o.menu.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) }))} maxLength={20} aria-label={`Name of ${m.to}`} />
            <label className="af__label"><input type="checkbox" checked={m.show !== false} onChange={(e) => setV((o) => ({ ...o, menu: o.menu.map((x, j) => (j === i ? { ...x, show: e.target.checked } : x)) }))} /> Show</label>
            <span className="muted small">{m.to}</span>
          </div>
        ))}
      </Section>
      <Section id="numbers" title="Numbers and tracking">
        <div className="arow">
          <Field label="Students trained" error={errs.students_trained} hint="Use a number you can back up, e.g. 3,000+."><input value={sc.students_trained || ''} onChange={setSc1('students_trained')} maxLength={20} /></Field>
          <Field label="Year founded" error={errs.founded_year} hint="Used for “years of experience”."><input value={sc.founded_year || ''} onChange={setSc1('founded_year')} maxLength={4} inputMode="numeric" /></Field>
        </div>
        <Field label="Google reviews link" error={errs.google_reviews_url} hint="Your Google Business profile link."><input value={sc.google_reviews_url || ''} onChange={setSc1('google_reviews_url')} /></Field>
        <Field label="Google Analytics ID (optional)" error={errs.ga_id} hint="Looks like G-XXXXXXXXXX. Empty turns tracking off."><input value={sc.ga_id || ''} onChange={(e) => setSc((o) => ({ ...o, ga_id: e.target.value.trim().toUpperCase() }))} maxLength={20} /></Field>
      </Section>
      <Section id="seo" title="Google search texts" help="The title and description Google shows for each page, and the picture used when a link is shared on WhatsApp or Facebook. Titles get “| Prakash Training Institute” added.">
        <ImageField label="Share picture" value={seo.ogImage} onChange={(x) => setV((o) => ({ ...o, seo: { ...o.seo, ogImage: x || '/static/people/drimage1.png' } }))} hint="Wide pictures (1200×630) look best." />
        {Object.entries(seo.pages).map(([path, p]) => (
          <div key={path} className="cfield">
            <strong>{SEO_LABELS[path] || path}</strong>
            <Field label="Title"><input value={p.title} onChange={(e) => setV((o) => ({ ...o, seo: { ...o.seo, pages: { ...o.seo.pages, [path]: { ...p, title: e.target.value } } } }))} maxLength={120} /></Field>
            {path === '' && <span className="af__hint">Empty uses the full website name as the title.</span>}
            <Count v={p.title} max={60} />
            <Field label="Description"><textarea rows={2} value={p.description} onChange={(e) => setV((o) => ({ ...o, seo: { ...o.seo, pages: { ...o.seo.pages, [path]: { ...p, description: e.target.value } } } }))} maxLength={320} /></Field>
            <Count v={p.description} max={160} />
          </div>
        ))}
      </Section>
      <div className="savebar">
        <button className="abtn abtn--primary" onClick={save} disabled={busy || !dirty}>{busy ? 'Saving…' : 'Save changes'}</button>
        {dirty && <span className="muted small">You have unsaved changes.</span>}
      </div>
    </>
  );
}
