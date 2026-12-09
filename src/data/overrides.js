/**
 * Website content that the owner can edit in Admin > Website content.
 * The files content.js and site.js hold the built-in text. The edited text is saved in the database
 * and written over these same objects when the page loads, so every page picks it up without changes.
 */
import * as C from './content';
import * as S from './site';
export const EDITABLE = {
  HOME: C.HOME, ABOUT: C.ABOUT, FOUNDER: C.FOUNDER, CONTACT: C.CONTACT, COURSE_PAGE: C.COURSE_PAGE,
  FOUNDER_TRAINER: C.FOUNDER_TRAINER, PHOTOS: C.PHOTOS,
  SITE: S.SITE, OPTIONS: S.OPTIONS, MENU: S.MENU, SEO_EDIT: S.SEO_EDIT, INTERESTS: S.INTERESTS, WHY: S.WHY, FAQS: S.FAQS, HERO_SLIDES: S.HERO_SLIDES, REVIEWS: S.REVIEWS,
  EVENT_PHOTOS: S.EVENT_PHOTOS, LANGUAGES: S.LANGUAGES, JOURNEY: S.JOURNEY, GALLERY: S.GALLERY, WHY_SLIDES: S.WHY_SLIDES,
};
const clone = (v) => JSON.parse(JSON.stringify(v));
/** Untouched copy of the built-in text, taken before any edited text is applied. */
export const DEFAULTS = Object.fromEntries(Object.entries(EDITABLE).map(([k, v]) => [k, clone(v)]));
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
function assign(target, source) {
  if (Array.isArray(target)) {
    target.length = 0;
    source.forEach((x) => target.push(clone(x)));
    return;
  }
  Object.keys(source).forEach((k) => {
    const v = source[k];
    if (isObj(v) && isObj(target[k])) assign(target[k], v);
    else if (Array.isArray(v) && Array.isArray(target[k])) assign(target[k], v);
    else {
      try { target[k] = Array.isArray(v) || isObj(v) ? clone(v) : v; } catch { /* read-only value such as SITE.url */ }
    }
  });
}
/** Resets every section to the built-in text, then applies the saved edits. */
export function applyOverrides(saved = {}) {
  Object.keys(EDITABLE).forEach((k) => {
    assign(EDITABLE[k], DEFAULTS[k]);
    const o = saved[k];
    if (o && typeof o === 'object') assign(EDITABLE[k], o);
  });
  const map = EDITABLE.SITE.mapEmbed;
  if (typeof map === 'string' && !/^https:\/\/www\.google\.com\/maps\//.test(map)) EDITABLE.SITE.mapEmbed = DEFAULTS.SITE.mapEmbed;
}
export const currentContent = (key) => clone(EDITABLE[key]);
