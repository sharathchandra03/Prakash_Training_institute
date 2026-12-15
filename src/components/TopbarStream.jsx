import { useEffect, useRef } from 'react';

/**
 * Animation for the top contact strip, taken from the Particle Drift hero: the same ASCII characters
 * and light beams, turned sideways so they flow along the strip like a data stream.
 * Characters drift left to right, glow when they pass a beam, and a few bright beams streak across.
 * Pauses when the tab is hidden and stays still for visitors who prefer reduced motion.
 */
const CHARS = '0123456789ABCDEF@#$%&*<>/'.split('');

export default function TopbarStream() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0, h = 0, raf = 0, nodes = [], beams = [];
    const rnd = (a, b) => a + Math.random() * (b - a);
    const setup = () => {
      w = canvas.clientWidth; h = canvas.clientHeight;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.max(14, Math.round(w / 38));
      nodes = Array.from({ length: n }, () => ({ x: rnd(0, w), y: rnd(8, h - 8), vx: rnd(0.12, 0.4), c: CHARS[(Math.random() * CHARS.length) | 0] }));
      beams = Array.from({ length: 5 }, () => ({ x: rnd(-w, w), y: rnd(4, h - 4), len: rnd(90, 220), vx: rnd(2.2, 4.2), a: rnd(0.25, 0.6) }));
    };
    const frame = () => {
      ctx.clearRect(0, 0, w, h);
      for (const b of beams) {
        if (!still) b.x += b.vx;
        if (b.x - b.len > w) { b.x = -40; b.y = rnd(4, h - 4); }
        const g = ctx.createLinearGradient(b.x - b.len, 0, b.x, 0);
        g.addColorStop(0, 'rgba(255,140,60,0)'); g.addColorStop(1, `rgba(255,178,102,${b.a})`);
        ctx.strokeStyle = g; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(b.x - b.len, b.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      ctx.font = '11px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (const n of nodes) {
        if (!still) n.x += n.vx;
        if (n.x > w + 12) { n.x = -12; n.y = rnd(8, h - 8); }
        let lit = false;
        for (const b of beams) if (Math.abs(n.y - b.y) < 7 && n.x < b.x && n.x > b.x - b.len) { lit = true; break; }
        if (lit && Math.random() > 0.9) n.c = CHARS[(Math.random() * CHARS.length) | 0];
        ctx.fillStyle = lit ? '#ffd9b0' : 'rgba(255,190,130,0.34)';
        ctx.fillText(n.c, n.x, n.y);
      }
      if (!still && !document.hidden) raf = requestAnimationFrame(frame);
      else if (!still) raf = window.setTimeout(() => { raf = requestAnimationFrame(frame); }, 500);
    };
    setup(); frame();
    window.addEventListener('resize', setup);
    return () => { window.removeEventListener('resize', setup); cancelAnimationFrame(raf); clearTimeout(raf); };
  }, []);
  return <canvas ref={ref} className="topbar__stream" aria-hidden="true" />;
}
