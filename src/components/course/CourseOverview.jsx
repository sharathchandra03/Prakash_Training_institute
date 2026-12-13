import { highlight } from '../../lib/courseContent';
import LearningOutcomes from './LearningOutcomes';

/** Course text from the admin panel is trusted, sanitised HTML (same as before the redesign). */
export function Blocks({ blocks, keywords }) {
  return blocks.map((b, i) => (b.type === 'list'
    ? <LearningOutcomes key={i} items={b.items} />
    : <div key={i} className="cd-prose" data-cd style={{ '--i': 1 }} dangerouslySetInnerHTML={{ __html: keywords ? highlight(b.html, keywords) : b.html }} />));
}

/** Any text section of a course: heading, paragraphs and lists. */
export function CourseSection({ id, title, blocks, keywords, lead = false }) {
  return (
    <section id={id} className={`cd-sec${lead ? ' cd-sec--lead' : ''}`} aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`} className="cd-h2" data-cd>{title}</h2>
      <Blocks blocks={blocks} keywords={keywords} />
    </section>
  );
}

/** The opening text of the course, with the main subject words in bold. */
export default function CourseOverview({ section, blocks, keywords }) {
  return <CourseSection id={section.id} title="Course Overview" blocks={blocks} keywords={keywords} lead />;
}
