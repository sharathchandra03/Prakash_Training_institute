import { useEffect, useRef } from 'react';
import CourseInformation from './CourseInformation';
import CourseEnquiryForm from './CourseEnquiryForm';

const WIDE = '(min-width: 1081px)';
/**
 * Course facts and the enquiry form in one panel. On desktop the panel stays in view while the course
 * text scrolls. A panel taller than the screen sticks by its bottom edge instead, so the submit
 * button is always reachable, and it stops at the end of the course text, never over the footer.
 */
export default function CourseSidebar({ c }) {
  const card = useRef(null);
  useEffect(() => {
    const el = card.current;
    if (!el) return undefined;
    const update = () => {
      if (!window.matchMedia(WIDE).matches) { el.style.removeProperty('--cd-stick'); return; }
      const top = parseFloat(getComputedStyle(el).getPropertyValue('--cd-top')) || 84;
      const h = el.offsetHeight;
      const room = window.innerHeight - 16;
      el.style.setProperty('--cd-stick', `${h + top > room ? room - h : top}px`);
    };
    update();
    const ro = 'ResizeObserver' in window ? new ResizeObserver(update) : null;
    ro?.observe(el);
    window.addEventListener('resize', update);
    return () => { ro?.disconnect(); window.removeEventListener('resize', update); };
  }, []);
  return (
    <aside className="cd-side" aria-label="Course information and enquiry">
      <div className="cd-card" ref={card} data-cd="side">
        <CourseInformation c={c} />
        <CourseEnquiryForm c={c} />
      </div>
    </aside>
  );
}
