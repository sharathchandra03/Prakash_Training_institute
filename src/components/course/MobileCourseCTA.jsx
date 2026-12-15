import { useEffect, useState } from 'react';
import Icon from '../Icon';
import { SITE } from '../../data/site';
import { reducedMotion } from '../../hooks/useCourseUi';
import { Button6 } from '../ui/button-6';

const typingIn = (el) => !!el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);

function goToForm() {
  const el = document.getElementById('enquiry');
  if (!el) return;
  el.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
  setTimeout(() => el.querySelector('input[name="name"]')?.focus({ preventScroll: true }), reducedMotion() ? 0 : 600);
}

/**
 * Phone and tablet only. An inline button under "Course at a Glance" and a bottom bar with Call Now
 * and Get Course Details. The bar hides while the form is on screen or the keyboard is open.
 */
export default function MobileCourseCTA() {
  const [formSeen, setFormSeen] = useState(false);
  const [typing, setTyping] = useState(false);
  const [kb, setKb] = useState(false);
  const phone = SITE.phones[0];
  useEffect(() => {
    const el = document.getElementById('enquiry');
    if (!el || !('IntersectionObserver' in window)) return undefined;
    const io = new IntersectionObserver(([en]) => setFormSeen(en.isIntersecting), { threshold: 0.12 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    const vv = window.visualViewport;
    const onVv = () => setKb(!!vv && window.innerHeight - vv.height > 140);
    const onIn = (e) => { if (typingIn(e.target) && window.matchMedia('(pointer: coarse)').matches) setTyping(true); };
    const onOut = () => setTyping(false);
    vv?.addEventListener('resize', onVv);
    document.addEventListener('focusin', onIn);
    document.addEventListener('focusout', onOut);
    return () => { vv?.removeEventListener('resize', onVv); document.removeEventListener('focusin', onIn); document.removeEventListener('focusout', onOut); };
  }, []);
  const hidden = formSeen || typing || kb;
  // Page classes let the stylesheet keep the WhatsApp button clear of the bar and leave room under the footer.
  useEffect(() => {
    document.body.classList.add('cd-page');
    return () => document.body.classList.remove('cd-page', 'cd-bar-on');
  }, []);
  useEffect(() => { document.body.classList.toggle('cd-bar-on', !hidden); }, [hidden]);
  return (
    <>
      <div className="cd-mcta" data-cd>
        <Button6 variant="saffron" block className="cd-hb" onClick={goToForm}>Get Course Details <Icon name="arrow" size={20} /></Button6>
      </div>
      <div className={`cd-bar${hidden ? ' is-hidden' : ''}`} role="region" aria-label="Quick actions" inert={hidden}>
        {phone && <a className="cd-bar__call" href={`tel:${phone.tel}`}><Icon name="phone" size={18} /> Call Now</a>}
        <Button6 variant="saffron" className="cd-hb cd-hb--bar" onClick={goToForm}>Get Course Details</Button6>
      </div>
    </>
  );
}
