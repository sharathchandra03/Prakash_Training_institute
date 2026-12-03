import { useEffect, useId, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import Icon from '../../components/Icon';
import { PageHero } from '../../components/Blocks';
import useSeo from '../../hooks/useSeo';
import { api } from '../../lib/api';
import { useData } from '../../lib/data';
import { SITE } from '../../data/site';

/** Only allow redirects back into this site. */
export const safeNext = (n) => (n && n.startsWith('/') && !n.startsWith('//') ? n : '/mycourses');

export function Field({ id, label, error, required, hint, children }) {
  return (
    <div className={`field${error ? ' has-error' : ''}`}>
      <label htmlFor={id}>{label}{required && <span className="req"> *</span>}</label>
      {children}
      {hint && !error && <span className="field__hint">{hint}</span>}
      {error && <span className="field__err" id={`${id}-err`}>{error}</span>}
    </div>
  );
}

/** Step 2 of login and registration: enter the 6-digit code that was emailed (and texted, if SMS is set up). */
function CodeStep({ purpose, sentTo, onDone, onBack }) {
  const uid = useId();
  const [otp, setOtp] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(45);
  const [sent, setSent] = useState(sentTo);
  useEffect(() => {
    if (wait <= 0) return undefined;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const submit = async (e) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(otp)) { setErr('Enter the 6-digit code.'); return; }
    setBusy(true); setErr('');
    try {
      const j = await api(`/auth/${purpose}/verify`, { method: 'POST', body: { otp } });
      onDone(j.student);
    } catch (x) {
      setErr(x.message);
      if (x.status === 410) onBack();
    } finally { setBusy(false); }
  };
  const resend = async () => {
    setErr('');
    try {
      const j = await api('/auth/resend', { method: 'POST', body: { purpose } });
      setSent(j.sent_to); setWait(45); setOtp('');
    } catch (x) { setErr(x.message); }
  };

  return (
    <form className="form" onSubmit={submit} noValidate>
      <p className="muted">We sent a 6-digit code to <strong>{sent.join(' and ')}</strong>. It is valid for 10 minutes. Check your spam folder if you cannot see it.</p>
      <Field id={uid} label="6-digit code" error={err} required>
        <input id={uid} className="otp-input" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} autoFocus aria-invalid={!!err} />
      </Field>
      <button className="btn btn--saffron btn--block" disabled={busy}><span>{busy ? 'Checking...' : 'Verify and continue'} <Icon name="arrow" size={18} /></span></button>
      <div className="row-act row-act--tight">
        <button type="button" className="link-btn" onClick={resend} disabled={wait > 0}>{wait > 0 ? `Send a new code in ${wait}s` : 'Send a new code'}</button>
        <button type="button" className="link-btn" onClick={onBack}>Change details</button>
      </div>
    </form>
  );
}

export function Login() {
  useSeo({ title: 'Student Login', path: 'login', noindex: true });
  const { student, setStudent, reload } = useData();
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [step, setStep] = useState({ name: 'id' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const uid = useId();
  if (student && step.name !== 'done') return <Navigate to={next} replace />;

  const start = async (e) => {
    e.preventDefault();
    const v = identifier.trim();
    if (!v) { setErr('Enter your registered mobile number or email.'); return; }
    setBusy(true); setErr('');
    try {
      const j = await api('/auth/login/start', { method: 'POST', body: { identifier: v } });
      setStep({ name: 'code', sentTo: j.sent_to });
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHero title="Student Login" lead="Log in with a one-time code to see your bookings, course materials and certificates." variant={2} />
      <section className="sec">
        <div className="container auth">
          <div className="panel">
            <h2>{step.name === 'code' ? 'Enter your code' : 'Log in'}</h2>
            {step.name === 'code' ? (
              <CodeStep purpose="login" sentTo={step.sentTo} onBack={() => setStep({ name: 'id' })}
                onDone={(s) => { setStep({ name: 'done' }); setStudent(s); reload(); navigate(next, { replace: true }); }} />
            ) : (
              <form className="form" onSubmit={start} noValidate>
                <Field id={uid} label="Mobile number or email" error={err} required hint="Use the mobile number or email you registered with.">
                  <input id={uid} value={identifier} onChange={(e) => setIdentifier(e.target.value)} autoComplete="username" maxLength={120} aria-invalid={!!err} autoFocus />
                </Field>
                <button className="btn btn--saffron btn--block" disabled={busy}><span>{busy ? 'Sending code...' : 'Send login code'} <Icon name="arrow" size={18} /></span></button>
              </form>
            )}
            <hr />
            <p className="muted">New student? <Link to={`/register?next=${encodeURIComponent(next)}`}>Create an account</Link></p>
          </div>
          <AuthAside />
        </div>
      </section>
    </>
  );
}

function AuthAside() {
  return (
    <aside className="auth__aside">
      <h3>With a student account you can</h3>
      <ul className="ticks">
        <li><Icon name="check" size={20} /> Reserve your seat with the token fee</li>
        <li><Icon name="check" size={20} /> See your batch dates and booking status</li>
        <li><Icon name="check" size={20} /> Open PDF notes and videos once your booking is confirmed</li>
        <li><Icon name="check" size={20} /> Download your course completion certificate</li>
      </ul>
      <p className="muted">Need help? Call <a href={`tel:${SITE.phones[0].tel}`}>{SITE.phones[0].label}</a>.</p>
    </aside>
  );
}

function useLocations(countryId, stateId) {
  const [countries, setCountries] = useState([]);
  const [states, setStates] = useState([]);
  const [cities, setCities] = useState([]);
  useEffect(() => { api('/locations/countries').then(setCountries).catch(() => {}); }, []);
  useEffect(() => { setStates([]); if (countryId) api(`/locations/states?country_id=${countryId}`).then(setStates).catch(() => {}); }, [countryId]);
  useEffect(() => { setCities([]); if (stateId) api(`/locations/cities?state_id=${stateId}`).then(setCities).catch(() => {}); }, [stateId]);
  return { countries, states, cities };
}

/** Profile fields shared by registration and the account page. */
export function ProfileFields({ v, set, errors, withContact }) {
  const uid = useId();
  const { countries, states, cities } = useLocations(v.country_id, v.state_id);
  useEffect(() => {
    if (!v.country_id && countries.length === 1) set('country_id', String(countries[0].id));
  }, [countries, v.country_id, set]);
  const inp = (name, extra = {}) => ({
    id: uid + name, name, value: v[name] ?? '', onChange: (e) => set(name, e.target.value),
    'aria-invalid': !!errors[name], ...extra,
  });
  return (
    <>
      <div className="form__row">
        <Field id={uid + 'name'} label="Full name" error={errors.name} required><input {...inp('name', { autoComplete: 'name', maxLength: 80 })} /></Field>
        <Field id={uid + 'education'} label="Education" error={errors.education}><input {...inp('education', { maxLength: 120, placeholder: 'e.g. 10th, 12th, ITI, BE' })} /></Field>
      </div>
      {withContact && (
        <div className="form__row">
          <Field id={uid + 'mobile'} label="Mobile number" error={errors.mobile} required><input {...inp('mobile', { type: 'tel', inputMode: 'tel', autoComplete: 'tel', maxLength: 14 })} /></Field>
          <Field id={uid + 'email'} label="Email" error={errors.email} required hint="Your login codes are sent here."><input {...inp('email', { type: 'email', autoComplete: 'email', maxLength: 120 })} /></Field>
        </div>
      )}
      <Field id={uid + 'address'} label="Address" error={errors.address} required><textarea {...inp('address', { rows: 2, maxLength: 500, autoComplete: 'street-address' })} /></Field>
      <div className="form__row form__row--3">
        <Field id={uid + 'country_id'} label="Country" error={errors.country_id} required>
          <select {...inp('country_id')} onChange={(e) => { set('country_id', e.target.value); set('state_id', ''); set('city_id', ''); }}>
            <option value="">Select</option>{countries.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field id={uid + 'state_id'} label="State" error={errors.state_id} required>
          <select {...inp('state_id')} onChange={(e) => { set('state_id', e.target.value); set('city_id', ''); }} disabled={!states.length}>
            <option value="">Select</option>{states.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field id={uid + 'city_id'} label="City" error={errors.city_id} required>
          <select {...inp('city_id')} disabled={!cities.length}>
            <option value="">Select</option>{cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
      </div>
      <div className="form__row">
        <Field id={uid + 'pincode'} label="PIN code" error={errors.pincode} required><input {...inp('pincode', { inputMode: 'numeric', maxLength: 6, autoComplete: 'postal-code' })} /></Field>
        <div />
      </div>
    </>
  );
}

export function Register() {
  useSeo({ title: 'Student Register', path: 'register', noindex: true });
  const { student, setStudent, reload } = useData();
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const navigate = useNavigate();
  const [v, setV] = useState({ name: '', education: '', mobile: '', email: '', address: '', country_id: '', state_id: '', city_id: '', pincode: '', consent: false });
  const [errors, setErrors] = useState({});
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState({ name: 'form' });
  const set = useState(() => (k, val) => setV((o) => ({ ...o, [k]: val })))[0];
  if (student && step.name !== 'done') return <Navigate to={next} replace />;

  const start = async (e) => {
    e.preventDefault();
    setBusy(true); setMsg(''); setErrors({});
    try {
      const j = await api('/auth/register/start', { method: 'POST', body: v });
      setStep({ name: 'code', sentTo: j.sent_to });
      window.scrollTo({ top: 0 });
    } catch (x) {
      setErrors(x.errors || {}); setMsg(x.message);
    } finally { setBusy(false); }
  };

  return (
    <>
      <PageHero title="Student Register" lead="Create your student account to book a course and follow your training." variant={3} />
      <section className="sec">
        <div className="container auth">
          <div className="panel">
            {step.name === 'code' ? (
              <>
                <h2>Verify your email</h2>
                <CodeStep purpose="register" sentTo={step.sentTo} onBack={() => setStep({ name: 'form' })}
                  onDone={(s) => { setStep({ name: 'done' }); setStudent(s); reload(); navigate(next, { replace: true }); }} />
              </>
            ) : (
              <form className="form" onSubmit={start} noValidate>
                <h2>Your details</h2>
                {msg && <div className="alert alert--error" role="alert">{msg}</div>}
                <ProfileFields v={v} set={set} errors={errors} withContact />
                <div className={`check${errors.consent ? ' has-error' : ''}`}>
                  <input id="reg-consent" type="checkbox" checked={v.consent} onChange={(e) => set('consent', e.target.checked)} />
                  <label htmlFor="reg-consent">I accept the <Link to="/terms-conditions" target="_blank">Terms &amp; Conditions</Link> and <Link to="/privacy-policy" target="_blank">Privacy Policy</Link>.</label>
                  {errors.consent && <span className="field__err">Please accept to continue.</span>}
                </div>
                <button className="btn btn--saffron btn--block" disabled={busy}><span>{busy ? 'Sending code...' : 'Register Now'} <Icon name="arrow" size={18} /></span></button>
                <p className="muted">Already registered? <Link to={`/login?next=${encodeURIComponent(next)}`}>Log in</Link></p>
              </form>
            )}
          </div>
          <AuthAside />
        </div>
      </section>
    </>
  );
}
