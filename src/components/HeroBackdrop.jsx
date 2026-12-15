import ParticleDrift from '@/components/ui/particle-drift';

/**
 * Particle Drift background for every hero banner (home, inner pages, course, founder, blog post).
 * It sits behind the hero text and ignores the mouse. `screen` blending drops the iframe's black
 * backdrop, so only the particles and beams show over the hero's own surface and ambient light.
 */
export default function HeroBackdrop() {
  return (
    <div className="hero-backdrop" aria-hidden="true">
      <ParticleDrift mode="dark" />
    </div>
  );
}
