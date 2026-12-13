import Icon from '../Icon';
import { benefitItem } from '../../lib/courseContent';

export default function CourseBenefits({ benefits }) {
  const items = (benefits || []).filter((b) => String(b).trim()).map(benefitItem);
  if (!items.length) return null;
  return (
    <section id="benefits" className="cd-sec" aria-labelledby="benefits-h">
      <h2 id="benefits-h" className="cd-h2" data-cd>Benefits of Our Training Course</h2>
      <ul className="cd-ben">
        {items.map((b, i) => (
          <li key={b.title + i} className={b.desc ? 'cd-ben__wide' : undefined} data-cd="scale" style={{ '--i': i }}>
            <span className="cd-ben__ico"><Icon name={b.icon} size={22} /></span>
            <span className="cd-ben__txt"><strong>{b.title}</strong>{b.desc && <span>{b.desc}</span>}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
