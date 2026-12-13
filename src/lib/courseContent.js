/**
 * Turns a course record into the pieces the course page shows.
 * Everything here reads only the course's own data (intro text, benefits, timing, level), so courses
 * added later in the admin panel get the same layout with no code change.
 */
import { SITE } from '../data/site';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

/** Cuts the course text at each heading so every part gets its own section and menu link. */
export function splitSections(html) {
  const parts = String(html || '').split(/<h2>/i);
  const out = [];
  if (parts[0].trim()) out.push({ id: 'overview', title: 'Overview', html: parts[0] });
  parts.slice(1).forEach((p, i) => {
    const [title, ...rest] = p.split(/<\/h2>/i);
    const clean = title.replace(/<[^>]+>/g, '').trim();
    out.push({ id: `s${i + 1}-${clean.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`, title: clean, html: rest.join('</h2>') });
  });
  return out;
}

/** Splits a section's HTML into plain text blocks and lists, in their original order. */
export function parseBlocks(html) {
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');
  const out = [];
  let buf = '';
  const flush = () => { if (buf.trim()) out.push({ type: 'html', html: buf }); buf = ''; };
  doc.body.childNodes.forEach((n) => {
    if (n.nodeType === 1 && (n.tagName === 'UL' || n.tagName === 'OL')) {
      flush();
      const items = [...n.children].filter((li) => li.tagName === 'LI').map((li) => li.innerHTML.trim()).filter(Boolean);
      if (items.length) out.push({ type: 'list', items });
    } else if (n.nodeType === 1) buf += n.outerHTML;
    else if (n.nodeType === 3 && n.textContent.trim()) buf += `<p>${esc(n.textContent.trim())}</p>`;
  });
  flush();
  return out;
}

/** Wraps the first mention of each keyword in <strong>, leaving tags and links untouched. */
export function highlight(html, terms) {
  const words = [...new Set((terms || []).map((t) => String(t).trim()).filter((t) => t.length >= 4))];
  if (!words.length) return html;
  const re = new RegExp(`\\b(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\b`, 'i');
  const seen = new Set();
  let inLink = 0;
  return html.split(/(<[^>]+>)/).map((part) => {
    if (part.startsWith('<')) {
      if (/^<a[\s>]/i.test(part)) inLink += 1;
      else if (/^<\/a>/i.test(part)) inLink = Math.max(0, inLink - 1);
      return part;
    }
    if (inLink) return part;
    let rest = part;
    let res = '';
    for (;;) {
      const m = re.exec(rest);
      if (!m || seen.has(m[1].toLowerCase())) { res += rest; break; }
      seen.add(m[1].toLowerCase());
      res += `${rest.slice(0, m.index)}<strong class="cd-kw">${m[1]}</strong>`;
      rest = rest.slice(m.index + m[1].length);
    }
    return res;
  }).join('');
}

const AUDIENCE_ICONS = [
  [/owner|shop|business|entrepreneur|open (their|your|an?) own/i, 'store'],
  [/technician|repairing|already|working|staff|skills/i, 'wrench'],
  [/beginner|student|starting|fresher|learner|anyone|limited time/i, 'cap'],
];
const audienceIcon = (t) => (AUDIENCE_ICONS.find(([re]) => re.test(t)) || [0, 'users'])[1];

/**
 * Reads "Who is this course for" when its first sentence lists groups ("A who ..., B who ..., and C who ...").
 * Returns null when the text is not shaped like that, so the section then shows as normal text.
 */
export function parseAudience(blocks) {
  const first = blocks[0];
  if (!first || first.type !== 'html') return null;
  const doc = new DOMParser().parseFromString(`<body>${first.html}</body>`, 'text/html');
  const p = doc.body.firstElementChild;
  if (!p || p.tagName !== 'P' || p.children.length) return null;
  const text = p.textContent.replace(/\s+/g, ' ').trim();
  const m = text.match(/^(.+?[.!?])(?:\s+([\s\S]*))?$/);
  if (!m) return null;
  const sentence = m[1].replace(/[.!?]$/, '');
  if (/[?:;]/.test(sentence)) return null;
  const parts = sentence.split(/,\s*(?:and\s+)?/).map((s) => s.trim()).filter(Boolean);
  if (parts.length < 2 || parts.length > 6 || parts.some((x) => x.split(' ').length < 2 || x.length > 130)) return null;
  const items = parts.map((x) => {
    const w = x.match(/^(.+?)\s+(who\s+.+)$/i);
    return { icon: audienceIcon(x), title: cap(w ? w[1] : x), desc: w ? cap(w[2]) : '' };
  });
  p.remove();
  const rest = `${m[2] ? `<p>${esc(m[2])}</p>` : ''}${doc.body.innerHTML}`;
  return { items, rest: [...(rest.trim() ? [{ type: 'html', html: rest }] : []), ...blocks.slice(1)] };
}

const BENEFIT_ICONS = [
  [/faculty|trainer|teacher|instructor/i, 'users'],
  [/lab/i, 'flask'],
  [/age|welcome|everyone/i, 'user'],
  [/support|help/i, 'headset'],
  [/curriculum|syllabus/i, 'book'],
  [/machine|equipment|tool/i, 'wrench'],
  [/certificate/i, 'award'],
  [/pdf|notes|material/i, 'file'],
  [/business|shop|placement|job/i, 'briefcase'],
  [/language|classes in|hindi|english/i, 'language'],
];
/** One benefit line becomes a title, an optional description (text after a colon) and an icon. */
export function benefitItem(text) {
  const raw = String(text).replace(/(\d\+)(?=[A-Za-z])/g, '$1 ').trim();
  const i = raw.indexOf(':');
  const title = (i > 0 ? raw.slice(0, i) : raw).replace(/[\s.]+$/, '').trim();
  const desc = i > 0 ? raw.slice(i + 1).trim().replace(/\.$/, '') : '';
  return { title, desc, icon: (BENEFIT_ICONS.find(([re]) => re.test(raw)) || [0, 'check'])[1] };
}

/** "10:15 AM – 7:15 PM (Mon – Sat) · 11:15 AM – 6:15 PM (Sat – Sun)" becomes one entry per schedule. */
export function parseTimings(timing) {
  const segs = String(timing || '').split(/\s*[·|•;\n]\s*/).map((s) => s.trim()).filter(Boolean);
  const list = segs.map((seg) => {
    const m = seg.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
    if (!m || !m[1]) return { time: seg, days: '', kind: '' };
    const weekend = /sun|weekend/i.test(m[2]) && !/mon/i.test(m[2]);
    return { time: m[1], days: m[2], kind: weekend ? 'Weekend' : /mon/i.test(m[2]) ? 'Weekday' : '' };
  });
  // Only name the schedules ("Weekday", "Weekend") when there are two or more to tell apart.
  return list.map((x) => (list.length > 1 ? x : { ...x, kind: '' }));
}

/** Rows for "Course at a Glance". Only values that exist for this course are returned. */
export function courseFacts(c) {
  const timings = parseTimings(c.timing);
  const rows = [];
  const batchInDuration = /batch/i.test(c.duration || '');
  const kinds = new Set(timings.map((t) => t.kind));
  const batch = batchInDuration ? c.duration : (kinds.has('Weekday') && kinds.has('Weekend') ? 'Weekday and weekend batches' : '');
  const duration = batchInDuration ? '' : c.duration;
  const cert = (c.benefits || []).find((b) => /certificate/i.test(b));
  if (duration) rows.push({ key: 'duration', icon: 'calendar', label: 'Course Duration', value: duration });
  if (batch) rows.push({ key: 'batch', icon: 'layers', label: 'Batch Type', value: batch });
  if (timings.length) rows.push({ key: 'timing', icon: 'clock', label: 'Class Timings', timings });
  if (c.level) rows.push({ key: 'level', icon: 'signal', label: 'Difficulty Level', value: c.level, badge: /experienced|advanced|master/i.test(c.level) ? 'dark' : 'blue' });
  if (cert) rows.push({ key: 'cert', icon: 'award', label: 'Certification', value: cert.replace(/[\s.]+$/, '') });
  if (SITE.shortAddress) rows.push({ key: 'loc', icon: 'pin', label: 'Location', value: SITE.shortAddress });
  return rows;
}
