import { useMemo, useRef } from 'react';
import { VideoPreview } from '../Blocks';
import { parseAudience, parseBlocks, splitSections } from '../../lib/courseContent';
import { useCourseReveal, useScrollSpy } from '../../hooks/useCourseUi';
import CourseNavigation from './CourseNavigation';
import CourseOverview, { CourseSection } from './CourseOverview';
import CourseAudience from './CourseAudience';
import CourseBenefits from './CourseBenefits';
import CourseFAQ from './CourseFAQ';
import CourseSidebar from './CourseSidebar';
import MobileCourseCTA from './MobileCourseCTA';

/**
 * Body of every course page: section menu and text on the left, facts and enquiry form on the right.
 * Built from the course record alone, so new courses from the admin panel use it without changes.
 */
export default function CourseDetailsLayout({ c }) {
  const root = useRef(null);
  const sections = useMemo(() => splitSections(c.intro_html).map((s) => {
    const blocks = parseBlocks(s.html);
    const who = s.id !== 'overview' && /^who\b/i.test(s.title);
    return { ...s, blocks, audience: who ? parseAudience(blocks) : null, who };
  }), [c.intro_html]);
  const hasBenefits = (c.benefits || []).some((b) => String(b).trim());
  const nav = useMemo(() => [
    ...sections.map((s) => ({ id: s.id, title: s.title })),
    ...(hasBenefits ? [{ id: 'benefits', title: 'Benefits' }] : []),
    ...(c.youtube_id ? [{ id: 'preview', title: 'Preview' }] : []),
    { id: 'faq', title: 'FAQ' },
  ], [sections, hasBenefits, c.youtube_id]);
  const getOffset = () => {
    const n = root.current?.querySelector('.cd-nav');
    return n ? (parseFloat(getComputedStyle(n).top) || 0) + n.offsetHeight + 24 : 140;
  };
  const [active, select] = useScrollSpy(nav.map((x) => x.id), getOffset);
  useCourseReveal(root, c.slug);
  const keywords = c.tags || [];
  return (
    <section className="cd" ref={root} aria-label={`${c.name} details`}>
      <div className="cd__wrap">
        <div className="cd-main">
          <CourseNavigation items={nav} active={active} onSelect={select} />
          {sections.map((s) => {
            if (s.id === 'overview') return <CourseOverview key={s.id} section={s} blocks={s.blocks} keywords={keywords} />;
            if (s.who) return <CourseAudience key={s.id} id={s.id} title={s.title} blocks={s.blocks} audience={s.audience} />;
            return <CourseSection key={s.id} id={s.id} title={s.title} blocks={s.blocks} />;
          })}
          <CourseBenefits benefits={c.benefits} />
          {c.youtube_id && (
            <section id="preview" className="cd-sec" aria-labelledby="preview-h">
              <h2 id="preview-h" className="cd-h2" data-cd>Watch a course preview</h2>
              <VideoPreview id={c.youtube_id} title={`${c.name} preview`} />
            </section>
          )}
          <CourseFAQ />
        </div>
        <CourseSidebar c={c} />
        <MobileCourseCTA />
      </div>
    </section>
  );
}
