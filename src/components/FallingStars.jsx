import FallingStarsBg from '@/components/ui/fancy-bg-falling-stars';
/** Falling-stars backdrop for a dark section. Replaces <Ambient /> where used. Follows the section's text colour. */
export default function FallingStars({ count = 160, seed = 1 }) {
  return (
    <div className="fstars" aria-hidden="true">
      <FallingStarsBg count={count} seed={seed} />
    </div>
  );
}
