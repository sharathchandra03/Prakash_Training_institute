/**
 * Look of the top banner on each course page. The admin chooses these values per course
 * (Admin > Courses > edit > "Course page pictures and look"). Keep this list in step with
 * hero_style_clean() in public/api/lib/course.php, which accepts only these values.
 */
export const HERO_DEFAULTS = {
  bg_show: 1, bg_opacity: 16, bg_blur: 0, bg_position: 'center', bg_theme: 'navy',
  img_show: 1, img_fit: 'cover', img_position: 'center', img_zoom: 100, img_frame: 'glass', img_ratio: '16/9',
};
export const THEMES = {
  navy: { label: 'Graphite (default)', a: 'var(--color-surface-dark)', b: 'var(--color-card-dark)' },
  blue: { label: 'Bright blue', a: '#08285c', b: '#0a5fb8' },
  teal: { label: 'Teal', a: '#06222e', b: '#0b6a73' },
  green: { label: 'Green', a: '#07240f', b: '#14772a' },
  saffron: { label: 'Saffron', a: '#3a1a02', b: '#c2610a' },
  purple: { label: 'Purple', a: '#1a0b3a', b: '#4a2aa6' },
  black: { label: 'Black', a: '#0b0b0a', b: '#262624' },
};
export const POSITIONS = [['center', 'Centre'], ['top', 'Top'], ['bottom', 'Bottom'], ['left', 'Left'], ['right', 'Right']];
export const RATIOS = [['16/9', 'Wide (16:9)'], ['3/2', 'Photo (3:2)'], ['4/3', 'Standard (4:3)'], ['1/1', 'Square'], ['4/5', 'Tall (4:5)']];
export const FRAMES = [['glass', 'Glass frame (default)'], ['plain', 'Thin white border'], ['none', 'No frame']];
export const FITS = [['cover', 'Fill the frame (may crop)'], ['contain', 'Show the whole picture']];

export const heroStyle = (raw) => ({ ...HERO_DEFAULTS, ...(raw && typeof raw === 'object' ? raw : {}) });
/** Inline styles for the banner pieces, shared by the course page and the admin preview. */
export function heroCss(raw) {
  const s = heroStyle(raw);
  const t = THEMES[s.bg_theme] || THEMES.navy;
  return {
    s,
    section: { background: `linear-gradient(160deg, ${t.a}, ${t.b})` },
    bg: { opacity: Number(s.bg_opacity) / 100, filter: `blur(${Number(s.bg_blur)}px) saturate(.6)`, backgroundPosition: s.bg_position === 'center' ? 'center' : s.bg_position },
    img: { aspectRatio: String(s.img_ratio).replace('/', ' / '), objectFit: s.img_fit, objectPosition: s.img_position === 'center' ? 'center' : s.img_position, transform: `scale(${Number(s.img_zoom) / 100})` },
  };
}
