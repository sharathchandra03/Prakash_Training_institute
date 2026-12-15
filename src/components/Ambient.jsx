import BackgroundPixelStars from './ui/background-pixel-stars';

/**
 * Section backdrop used by every dark section (page banners, "Why choose us", CTA bands, heroes).
 * It now renders the pixel starfield with shooting stars. The old CSS light shafts were removed from use.
 * The `variant` prop is kept so existing callers keep working; the starfield ignores it.
 */
export default function Ambient() {
  return (
    <div className="ambient-stars" aria-hidden="true">
      <BackgroundPixelStars />
    </div>
  );
}
