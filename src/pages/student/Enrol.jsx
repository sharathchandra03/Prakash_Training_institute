import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Icon from '../../components/Icon';
import { PageHero } from '../../components/Blocks';
import useSeo from '../../hooks/useSeo';
import { api } from '../../lib/api';
import { useData } from '../../lib/data';
import { SITE, rupees } from '../../data/site';
import NotFound from '../NotFound';

function loadRazorpay() {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) { resolve(); return; }
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = resolve;
    s.onerror = () => reject(new Error('Could not load the payment window. Please check your connection.'));
    document.body.appendChild(s);
  });
}

/** Reserve a seat: logged-in students pay the token fee online (Razorpay) or reserve and pay at the centre. */
export default function Enrol() {
  const { slug } = useParams();
  const { courseBySlug, student, payments, ready } = useData();
  const c = courseBySlug(slug);
  useSeo({ title: c ? `Register for ${c.name}` : 'Register', path: `enrol/${slug}`, noindex: true });
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  if (!c) return ready ? <NotFound /> : null;
  const online = payments?.mode === 'razorpay';

  const go = async () => {
    setBusy(true); setErr('');
    try {
      const j = await api('/payments/order', { method: 'POST', body: { course_id: c.id } });
      if (j.mode === 'offline') { navigate(`/mycourses/${j.booking.id}?new=1`); return; }
      await loadRazorpay();
      const rz = new window.Razorpay({
        ...j.checkout,
        theme: { color: '#0b2a5b' },
        handler: async (resp) => {
          try {
            const v = await api('/payments/verify', { method: 'POST', body: resp });
            navigate(`/mycourses/${v.booking.id}?new=1`);
          } catch (x) { setErr(x.message); setBusy(false); }
        },
        modal: { ondismiss: () => setBusy(false) },
      });
      rz.on('payment.failed', (r) => { setErr(r?.error?.description || 'The payment did not go through. You have not been charged.'); setBusy(false); });
      rz.open();
    } catch (x) {
      setErr(x.message);
      setBusy(false);
    }
  };

  return (
    <>
      <PageHero title="Register for Course" lead={c.name} crumbs={[['Courses', '/courses'], [c.name, `/courses/${c.slug}`]]} variant={3} />
      <section className="sec">
        <div className="container enrol">
          <div className="panel">
            <div className="enrol__course">
              <img src={c.image} alt="" width="240" height="135" />
              <div>
                <h2>{c.name}</h2>
                <p className="muted">{c.duration} · {c.timing}</p>
              </div>
            </div>
            <dl className="info">
              <div><dt>Token fee to reserve your seat</dt><dd>{rupees(c.token_fee)}</dd></div>
              <div><dt>Full course fee</dt><dd>Confirmed by our team when they call you</dd></div>
            </dl>
            {err && <div className="alert alert--error" role="alert">{err}</div>}
            {!student ? (
              <>
                <p>Log in or create a free student account to continue.</p>
                <div className="row-act">
                  <Link className="btn btn--saffron" to={`/login?next=${encodeURIComponent(`/enrol/${c.slug}`)}`}><span>Log in <Icon name="arrow" size={16} /></span></Link>
                  <Link className="btn btn--line" to={`/register?next=${encodeURIComponent(`/enrol/${c.slug}`)}`}><span>Register Now</span></Link>
                </div>
              </>
            ) : (
              <>
                <p>Logged in as <strong>{student.name}</strong> ({student.mobile}).</p>
                <button type="button" className="btn btn--saffron btn--lg btn--block" onClick={go} disabled={busy}>
                  <span>{busy ? 'Please wait...' : online ? `Pay ${rupees(c.token_fee)} and reserve my seat` : 'Reserve my seat'} <Icon name="arrow" size={18} /></span>
                </button>
                <p className="muted small">
                  {online
                    ? 'You will pay securely through Razorpay (UPI, cards, net banking). The token fee is part of your course fee.'
                    : `No online payment needed. Pay the ${rupees(c.token_fee)} token fee at the centre when you join.`}
                </p>
              </>
            )}
          </div>
          <aside className="enrol__side">
            <h2>What happens next</h2>
            <ol className="steps">
              <li><strong>Your seat is reserved</strong><span>You get a booking ID by email and in My Courses.</span></li>
              <li><strong>We call you</strong><span>to confirm the batch start date and the full course fee.</span></li>
              <li><strong>Start training</strong><span>Notes and videos open in My Courses once your booking is confirmed.</span></li>
            </ol>
            <p className="muted">Questions first? Call <a href={`tel:${SITE.phones[0].tel}`}>{SITE.phones[0].label}</a> or <Link to={`/enquire?course=${c.slug}`}>send an enquiry</Link>.</p>
          </aside>
        </div>
      </section>
    </>
  );
}
