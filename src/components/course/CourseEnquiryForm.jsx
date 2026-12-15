import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../Icon';
import { CourseSelect, Honeypot, useForm } from '../Forms';
import { SITE } from '../../data/site';
import { Button6 } from '../ui/button-6';

function Fld({ id, label, icon, error, required, optional, children }) {
  return (
    <div className={`cd-fld${error ? ' has-error' : ''}`}>
      <label htmlFor={id}>{label}{required && <span className="cd-req" aria-hidden="true"> *</span>}{optional && <span className="cd-opt"> (optional)</span>}</label>
      <div className="cd-fld__box">
        {icon && <Icon name={icon} size={18} className="cd-fld__ico" />}
        {children}
      </div>
      <div aria-live="polite">{error && <p className="cd-fld__err" id={`${id}-err`}>{error}</p>}</div>
    </div>
  );
}

/** The one enquiry form of the course page: same fields, validation, API call and fallback as before. */
export default function CourseEnquiryForm({ c }) {
  const f = useForm('callback', { name: '', phone: '', course: c.name, message: '' }, { successDelay: 1800 });
  const form = useRef(null);
  const [minH, setMinH] = useState(0);
  const sending = f.status.state === 'sending';
  const phone = SITE.phones[0];
  const fieldErr = Object.values(f.errors).some(Boolean);
  const ip = (id, name, extra = {}) => ({
    id, name, value: f.values[name] ?? '', onChange: f.onChange, onBlur: f.onBlur,
    'aria-invalid': !!f.errors[name], 'aria-describedby': f.errors[name] ? `${id}-err` : undefined, ...extra,
  });
  const submit = (e) => { setMinH(form.current?.offsetHeight || 0); f.onSubmit(e); };
  return (
    <div className="cd-enq" id="enquiry" data-cd style={{ '--i': 0 }}>
      {f.status.state === 'success' ? (
        <div className="cd-ok" role="status" style={{ minHeight: minH }}>
          <svg className="cd-ok__svg" viewBox="0 0 56 56" width="56" height="56" aria-hidden="true" focusable="false">
            <circle className="cd-ok__c" cx="28" cy="28" r="25" pathLength="1" />
            <path className="cd-ok__t" d="M17 29.5l7.5 7.5L39.5 20" pathLength="1" />
          </svg>
          <h3>Thank you!</h3>
          <p>We have received your request. Our team will contact you shortly.</p>
        </div>
      ) : (
        <>
          <h3 className="cd-enq__h">Get Course Fees &amp; Batch Details</h3>
          <p className="cd-enq__lead">Share your details and our training advisor will contact you.</p>
          <form ref={form} className="cd-form" onSubmit={submit} noValidate aria-label="Course enquiry">
            <Honeypot />
            <Fld id="cd-name" label="Full name" icon="user" error={f.errors.name} required>
              <input {...ip('cd-name', 'name', { type: 'text', autoComplete: 'name', maxLength: 80, placeholder: 'Your name', 'aria-required': true })} />
            </Fld>
            <Fld id="cd-phone" label="Mobile number" icon="phone" error={f.errors.phone} required>
              <input {...ip('cd-phone', 'phone', { type: 'tel', inputMode: 'tel', autoComplete: 'tel', maxLength: 20, placeholder: '10-digit mobile number', 'aria-required': true })} />
            </Fld>
            <Fld id="cd-course" label="Course" icon="book" error={f.errors.course}>
              <CourseSelect id="cd-course" value={f.values.course} onChange={f.onChange} error={f.errors.course} />
            </Fld>
            <Fld id="cd-msg" label="Comment" optional>
              <textarea {...ip('cd-msg', 'message', { rows: 2, maxLength: 1000, placeholder: 'Anything you would like us to know' })} />
            </Fld>
            {f.status.state === 'error' && !fieldErr && <p className="cd-enq__alert" role="alert">{f.status.message}</p>}
            <Button6 variant="saffron" block className="cd-hb" type="submit" disabled={sending} aria-busy={sending}>
              {sending ? <><span className="cd-spin" aria-hidden="true" /> Sending...</> : <>Get Fees &amp; Batch Details <Icon name="arrow" size={20} /></>}
            </Button6>
            <p className="cd-enq__fine">
              By submitting, you agree to be contacted about this enquiry. See our <Link to="/privacy-policy" target="_blank">Privacy Policy</Link>.
              {phone && <> Prefer to talk? <a href={`tel:${phone.tel}`}>Call {phone.label}</a></>}
            </p>
          </form>
        </>
      )}
    </div>
  );
}
