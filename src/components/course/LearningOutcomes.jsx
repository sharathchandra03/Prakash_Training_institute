/** Checklist of learning points. The tick draws itself when the list scrolls into view. */
export default function LearningOutcomes({ items }) {
  if (!items?.length) return null;
  const texts = items.map((h) => h.replace(/<[^>]+>/g, ''));
  const wide = texts.every((t) => t.length <= 130) && texts.reduce((a, t) => a + t.length, 0) / texts.length <= 85;
  return (
    <ul className={`cd-lo${wide ? ' cd-lo--2' : ''}`}>
      {items.map((html, i) => (
        <li key={i} data-cd style={{ '--i': i }}>
          <svg className="cd-lo__ico" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <circle className="cd-lo__bg" cx="12" cy="12" r="11" />
            <path className="cd-lo__tick" pathLength="1" d="M7.2 12.4l3.2 3.2 6.4-6.8" />
          </svg>
          <span dangerouslySetInnerHTML={{ __html: html }} />
        </li>
      ))}
    </ul>
  );
}
