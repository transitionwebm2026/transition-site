import { createRandom } from '@/lib/random';

/** Deterministic star field (seeded, so server and client render the same markup). No tiling, so no grid. */
const STARS = (() => {
  const rnd = createRandom(77);
  const colors = ['#F4ECE1', '#FFE2B0', '#F3C7CF', '#FFD6A8'];
  return Array.from({ length: 140 }, () => ({
    x: (rnd.next() * 100).toFixed(2),
    y: (rnd.next() * 100).toFixed(2),
    r: (0.4 + Math.pow(rnd.next(), 3) * 1.1).toFixed(2),
    o: (0.25 + rnd.next() * 0.65).toFixed(2),
    c: colors[rnd.weighted([0.5, 0.2, 0.15, 0.15])],
  }));
})();

/**
 * CSS/SVG stand-in for the WebGL space: warm nebula light toward the upper right (where the sun sits in 3D),
 * deep indigo below and a scatter of fine stars. Used by the no-WebGL fallback pages.
 */
export default function NebulaBackdrop({ focus = 'center' }: { focus?: 'center' | 'right' }) {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 bg-void">
      <div
        className="absolute inset-0"
        style={{
          background: [
            'radial-gradient(55% 45% at 80% 12%, rgba(255,122,69,0.16), transparent 70%)',
            'radial-gradient(45% 40% at 68% 30%, rgba(201,132,154,0.14), transparent 72%)',
            focus === 'right'
              ? 'radial-gradient(30% 45% at 75% 50%, rgba(255,201,138,0.16), transparent 70%)'
              : 'radial-gradient(35% 30% at 50% 38%, rgba(255,180,92,0.12), transparent 70%)',
            'radial-gradient(90% 60% at 15% 100%, rgba(27,22,66,0.85), transparent 70%)',
          ].join(', '),
        }}
      />
      <svg className="absolute inset-0 h-full w-full">
        {STARS.map((s, i) => (
          <circle key={i} cx={`${s.x}%`} cy={`${s.y}%`} r={s.r} fill={s.c} opacity={s.o} />
        ))}
      </svg>
    </div>
  );
}
