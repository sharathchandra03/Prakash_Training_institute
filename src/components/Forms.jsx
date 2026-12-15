import { useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from './Icon';
import Select from './Select';
import { LANGUAGES } from '../data/site';
import { useData } from '../lib/data';
import { api } from '../lib/api';
import { clean, validate } from '../lib/validate';
import { whatsappUrl } from '../lib/submit';
import { Button6 } from './ui/button-6';

const BATCHES = ['Weekday batch (Mon - Sat)', 'Weekend batch (Sat - Sun)', 'Not sure, please advise'];

/**
 * Shared form logic (validation, API call, WhatsApp fallback).
 * opts.successDelay: show a success state for that many ms before opening the thank-you page.
 */
export function useForm(type, initial, opts = {}) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ state: 'idle', message: '' });
  const navigate = useNavigate();
  const busy = useRef(false); // blocks a second submit while one is in flight or already accepted
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const onChange = (e) => {
    const { name, value, type: t, checked } = e.target;
    setValues((v) => ({ ...v, [name]: t === 'checkbox' ? checked : value }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: undefined }));
  };

  // Checks one field when the visitor leaves it, with the same rules as submit.
  const onBlur = (e) => {
    const { name } = e.target;
    if (!name || name === 'website') return;
    const err = validate(type, clean(values))[name];
    setErrors((er) => ((er[name] || undefined) === err ? er : { ...er, [name]: err }));
  };
  const onSubmit = async (e) => {
    e.preventDefault();
    if (busy.current) return;
    const form = e.currentTarget;
    if (form.elements.website?.value) { navigate('/thank-you'); return; } // honeypot: silently drop bots

    const data = clean(values);
    const errs = validate(type, data);
    setErrors(errs);
    if (Object.keys(errs).length) {
      setStatus({ state: 'error', message: 'Please fix the highlighted fields.' });
      const first = form.querySelector(`[name="${Object.keys(errs)[0]}"]`);
      first?.focus();
      return;
    }
    busy.current = true;
    setStatus({ state: 'sending', message: 'Sending...' });
    try {
      await api('/enquiry', { method: 'POST', body: { type, ...data } });
      if (opts.successDelay) {
        setStatus({ state: 'success', message: '' });
        timer.current = setTimeout(() => navigate('/thank-you'), opts.successDelay);
      } else navigate('/thank-you');
    } catch (err) {
      busy.current = false;
      if (err.status === 422) {
        setErrors(err.errors || {});
        setStatus({ state: 'error', message: err.message });
      } else if (err.status === 0 || err.status >= 500 || err.status === 404) {
        // Server unreachable: hand the enquiry to WhatsApp so it is not lost.
        const { consent, ...payload } = data;
        window.open(whatsappUrl(type, payload), '_blank', 'noopener');
        navigate('/thank-you?via=whatsapp');
      } else {
        setStatus({ state: 'error', message: err.message });
      }
    }
  };

  return { values, errors, status, onChange, onBlur, onSubmit };
}

function Field({ id, label, error, required, children }) {
  return (
    <div className={`field${error ? ' has-error' : ''}`}>
      <label htmlFor={id}>{label}{required && <span className="req"> *</span>}</label>
      {children}
      {error && <span className="field__err" id={`${id}-err`}>{error}</span>}
    </div>
  );
}

export function CourseSelect({ id, value, onChange, error, required }) {
  const { courses } = useData();
  const options = [{ value: '', label: 'Select a course' }, ...courses.map((c) => ({ value: c.name, label: c.name })), { value: 'Not sure yet', label: 'Not sure yet, need guidance' }];
  return <Select id={id} name="course" value={value} onChange={onChange} options={options} placeholder="Select a course" error={error} required={required} describedBy={error ? `${id}-err` : undefined} />;
}
export const Honeypot = () => (
  <div className="hp" aria-hidden="true">
    <label>Leave this empty<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
  </div>
);

function Submit({ status, children }) {
  return (
    <>
      <Button6 variant="saffron" block type="submit" disabled={status.state === 'sending'}>
        {status.state === 'sending' ? 'Sending...' : children} <Icon name="arrow" size={18} />
      </Button6>
      <p className={`form__status is-${status.state}`} role="alert">{status.state === 'error' ? status.message : ''}</p>
    </>
  );
}

const inputProps = (id, name, f, extra = {}) => ({
  id, name, value: f.values[name] ?? '', onChange: f.onChange,
  'aria-invalid': !!f.errors[name], 'aria-describedby': f.errors[name] ? `${id}-err` : undefined, ...extra,
});

export function CallbackForm({ course = '', button = 'Request a call back', withComment = false }) {
  const uid = useId();
  const f = useForm('callback', { name: '', phone: '', course, message: '' });
  return (
    <form className="form" onSubmit={f.onSubmit} noValidate>
      <Honeypot />
      <Field id={`${uid}n`} label="Full name" error={f.errors.name} required>
        <input {...inputProps(`${uid}n`, 'name', f, { type: 'text', autoComplete: 'name', maxLength: 80, placeholder: 'Your name' })} />
      </Field>
      <Field id={`${uid}p`} label="Mobile number" error={f.errors.phone} required>
        <input {...inputProps(`${uid}p`, 'phone', f, { type: 'tel', inputMode: 'tel', autoComplete: 'tel', maxLength: 20, placeholder: '10-digit mobile number' })} />
      </Field>
      <Field id={`${uid}c`} label="Course" error={f.errors.course}>
        <CourseSelect id={`${uid}c`} value={f.values.course} onChange={f.onChange} error={f.errors.course} />
      </Field>
      {withComment && (
        <Field id={`${uid}m`} label="Comment">
          <textarea {...inputProps(`${uid}m`, 'message', f, { rows: 3, maxLength: 1000 })} />
        </Field>
      )}
      <Submit status={f.status}>{button}</Submit>
    </form>
  );
}

const MSG = {
  custom: { label: 'Which topics do you want to learn?', ph: 'For example: iPhone charging faults, micro-soldering, laptop motherboard power faults...' },
  master: { label: 'Tell us about your repair experience', ph: 'What devices do you repair now, for how long, and which tracks interest you (Advanced Mobile, Advanced Laptop or both)?' },
};
export function EnrolForm({ course = '', kind = '' }) {
  const uid = useId();
  const f = useForm('enrol', { name: '', phone: '', email: '', city: '', course, batch: BATCHES[0], language: LANGUAGES[0], message: '', consent: false });
  return (
    <form className="form" onSubmit={f.onSubmit} noValidate>
      <Honeypot />
      <div className="form__row">
        <Field id={`${uid}n`} label="Full name" error={f.errors.name} required>
          <input {...inputProps(`${uid}n`, 'name', f, { type: 'text', autoComplete: 'name', maxLength: 80 })} />
        </Field>
        <Field id={`${uid}p`} label="Mobile number" error={f.errors.phone} required>
          <input {...inputProps(`${uid}p`, 'phone', f, { type: 'tel', inputMode: 'tel', autoComplete: 'tel', maxLength: 20 })} />
        </Field>
      </div>
      <div className="form__row form__row--3">
        <Field id={`${uid}e`} label="Email" error={f.errors.email}>
          <input {...inputProps(`${uid}e`, 'email', f, { type: 'email', autoComplete: 'email', maxLength: 120 })} />
        </Field>
        <Field id={`${uid}ci`} label="City" error={f.errors.city}>
          <input {...inputProps(`${uid}ci`, 'city', f, { type: 'text', autoComplete: 'address-level2', maxLength: 60 })} />
        </Field>
        <Field id={`${uid}l`} label="Class language">
          <Select id={`${uid}l`} name="language" value={f.values.language} onChange={f.onChange} options={LANGUAGES.map((l) => ({ value: l, label: l }))} />
        </Field>
      </div>
      <div className="form__row">
        <Field id={`${uid}c`} label="Course" error={f.errors.course} required>
          <CourseSelect id={`${uid}c`} value={f.values.course} onChange={f.onChange} error={f.errors.course} required />
        </Field>
        <Field id={`${uid}b`} label="Preferred batch">
          <Select id={`${uid}b`} name="batch" value={f.values.batch} onChange={f.onChange} options={BATCHES.map((b) => ({ value: b, label: b }))} />
        </Field>
      </div>
      <Field id={`${uid}m`} label={MSG[kind]?.label || 'Anything we should know?'}>
        <textarea {...inputProps(`${uid}m`, 'message', f, { rows: MSG[kind] ? 4 : 2, maxLength: 1000, placeholder: MSG[kind]?.ph || 'Your experience level, questions, preferred start date...' })} />
      </Field>
      <div className={`check${f.errors.consent ? ' has-error' : ''}`}>
        <input id={`${uid}k`} type="checkbox" name="consent" checked={f.values.consent} onChange={f.onChange} />
        <label htmlFor={`${uid}k`}>I agree to be contacted about this enquiry and accept the <Link to="/privacy-policy" target="_blank">Privacy Policy</Link>.</label>
        {f.errors.consent && <span className="field__err">{f.errors.consent}</span>}
      </div>
      <Submit status={f.status}>Submit enrollment request</Submit>
    </form>
  );
}

export function ContactForm() {
  const uid = useId();
  const f = useForm('contact', { name: '', phone: '', email: '', course: '', message: '' });
  return (
    <form className="form" onSubmit={f.onSubmit} noValidate>
      <Honeypot />
      <div className="form__row">
        <Field id={`${uid}n`} label="Full name" error={f.errors.name} required>
          <input {...inputProps(`${uid}n`, 'name', f, { type: 'text', autoComplete: 'name', maxLength: 80 })} />
        </Field>
        <Field id={`${uid}p`} label="Mobile number" error={f.errors.phone}>
          <input {...inputProps(`${uid}p`, 'phone', f, { type: 'tel', inputMode: 'tel', autoComplete: 'tel', maxLength: 20 })} />
        </Field>
      </div>
      <div className="form__row">
        <Field id={`${uid}e`} label="Email" error={f.errors.email} required>
          <input {...inputProps(`${uid}e`, 'email', f, { type: 'email', autoComplete: 'email', maxLength: 120 })} />
        </Field>
        <Field id={`${uid}s`} label="Select course" error={f.errors.course}>
          <CourseSelect id={`${uid}s`} value={f.values.course} onChange={f.onChange} error={f.errors.course} />
        </Field>
      </div>
      <Field id={`${uid}m`} label="Message" error={f.errors.message} required>
        <textarea {...inputProps(`${uid}m`, 'message', f, { rows: 5, maxLength: 2000 })} />
      </Field>
      <Submit status={f.status}>Send message</Submit>
    </form>
  );
}
