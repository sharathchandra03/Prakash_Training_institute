import Icon from '../Icon';
import { Blocks } from './CourseOverview';

/** "Who is this course for": one card per group when the text lists groups, otherwise plain text. */
export default function CourseAudience({ id, title, blocks, audience }) {
  return (
    <section id={id} className="cd-sec" aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`} className="cd-h2" data-cd>{title}</h2>
      {audience ? (
        <>
          <ul className="cd-aud">
            {audience.items.map((a, i) => (
              <li key={a.title} data-cd style={{ '--i': i }}>
                <div className="cd-aud__card">
                  <span className="cd-aud__ico"><Icon name={a.icon} size={22} /></span>
                  <h3>{a.title}</h3>
                  {a.desc && <p>{a.desc}</p>}
                </div>
              </li>
            ))}
          </ul>
          <Blocks blocks={audience.rest} />
        </>
      ) : <Blocks blocks={blocks} />}
    </section>
  );
}
