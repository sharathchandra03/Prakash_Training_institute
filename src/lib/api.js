/** Small client for the PHP API in /api. Sends the session cookie and the CSRF token on every request. */
let csrf = '';
export const setCsrf = (t) => { if (t) csrf = t; };

export class ApiError extends Error {
  constructor(status, message, errors = {}) {
    super(message);
    this.status = status;
    this.errors = errors || {};
  }
}

async function refreshCsrf() {
  const r = await fetch('/api/csrf', { credentials: 'same-origin' });
  const j = await r.json().catch(() => ({}));
  setCsrf(j.csrf);
}

export async function api(path, { method = 'GET', body, form, retry = true } = {}) {
  const headers = { Accept: 'application/json' };
  if (csrf) headers['X-CSRF-Token'] = csrf;
  let payload;
  if (form) {
    payload = new FormData();
    Object.entries(form).forEach(([k, v]) => {
      if (v === undefined || v === null) return;
      if (v instanceof File || v instanceof Blob) payload.append(k, v);
      else payload.append(k, typeof v === 'boolean' ? (v ? '1' : '') : String(v));
    });
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  let res;
  try {
    res = await fetch(`/api${path}`, { method, headers, body: payload, credentials: 'same-origin' });
  } catch {
    throw new ApiError(0, 'Network error. Please check your connection and try again.');
  }
  const json = await res.json().catch(() => ({}));
  if (json && json.csrf) setCsrf(json.csrf);
  if (res.status === 419 && retry) {
    await refreshCsrf();
    return api(path, { method, body, form, retry: false });
  }
  if (res.status === 401 && path.startsWith('/admin') && !/^\/admin\/(login|me|logout)/.test(path)) window.dispatchEvent(new Event('admin-session-ended'));
  if (!res.ok) throw new ApiError(res.status, json.message || 'Something went wrong. Please try again.', json.errors);
  return json;
}

export const fileUrl = (u) => u; // files are served by the API with the session cookie
