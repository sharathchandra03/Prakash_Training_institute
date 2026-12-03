
/** Trim, drop control characters and line breaks from single-line fields, cap length. */
export function clean(data) {
  const out = {};
  for (const [k, v] of Object.entries(data)) {
    if (typeof v !== 'string') { out[k] = v; continue; }
    const max = k === 'message' ? 2000 : 120;
    const s = k === 'message'
      ? v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
      : v.replace(/[\u0000-\u001F\u007F\s]+/g, ' ');
    out[k] = s.trim().slice(0, max);
  }
  return out;
}

export function validate(type, d) {
  const e = {};
  if ((d.name || '').length < 2) e.name = 'Please enter your name.';

  const digits = (d.phone || '').replace(/\D/g, '');
  const phoneOk = /^\+?[\d\s\-()]{10,20}$/.test(d.phone || '') && digits.length >= 10 && digits.length <= 15;
  if (type !== 'contact' && !phoneOk) e.phone = 'Please enter a valid mobile number.';
  if (type === 'contact' && d.phone && !phoneOk) e.phone = 'Please enter a valid mobile number.';

  if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) e.email = 'Please enter a valid email address.';
  if (type === 'contact') {
    if (!d.email) e.email = 'Please enter your email address.';
    if ((d.message || '').length < 5) e.message = 'Please write a short message.';
  }
  if (type === 'enrol') {
    if (!d.course) e.course = 'Please choose a course.';
    if (!d.consent) e.consent = 'Please accept the privacy policy to continue.';
  }
  return e;
}
