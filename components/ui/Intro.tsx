'use client';

import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { savedSound, setSound } from '@/lib/audio/control';
import { sound } from '@/lib/audio/engine';
import { useStore } from '@/lib/store';
import { useLocale } from '@/lib/useLocale';

/** The iris: number of blades, how far it turns while opening (rad) and how long it takes (s). */
const IRIS = { blades: 7, turn: 0.95, duration: 1.5 };
/** The shutter opens as soon as the scene is up, between these two waits (ms) — never later, scene or not. */
const MIN_WAIT = 350;
const MAX_WAIT = 2000;

/**
 * The iris as SVG paths, in screen pixels: the black field with a regular polygon cut out (`field`, even-odd),
 * each blade's straight edge — one side of the opening, carried on past the corner like the seams of a real
 * aperture (`blades`), and the opening's outline (`rim`). At r = 0 the edges meet in the middle: a closed lens.
 */
function irisPaths(cx: number, cy: number, r: number, rot: number, w: number, h: number) {
  const n = IRIS.blades;
  const reach = 2 * Math.hypot(w, h);
  const pts: [number, number][] = [];
  for (let k = 0; k < n; k++) {
    const a = rot + (k * 2 * Math.PI) / n - Math.PI / 2;
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  const f = (v: number) => v.toFixed(1);
  const rim = `M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z`;
  let blades = '';
  for (let k = 0; k < n; k++) {
    // Direction of the side from corner k to corner k+1 (defined even when r = 0).
    const d = rot + (k * 2 * Math.PI) / n + Math.PI / n;
    const [x, y] = pts[k];
    blades += `M${f(x)} ${f(y)}L${f(x + Math.cos(d) * reach)} ${f(y + Math.sin(d) * reach)}`;
  }
  return { field: `M-4 -4H${w + 4}V${h + 4}H-4Z${rim}`, blades, rim };
}

/** The closed lens shown until the iris opens, centred on 0,0: seams plus one shaded wedge per blade. */
const CLOSED = irisPaths(0, 0, 0, 0, 100, 100).blades;
const WEDGES = Array.from({ length: IRIS.blades }, (_, k) => {
  const at = (i: number) => {
    const a = (i * 2 * Math.PI) / IRIS.blades + Math.PI / IRIS.blades;
    return `${(220 * Math.cos(a)).toFixed(1)} ${(220 * Math.sin(a)).toFixed(1)}`;
  };
  return { d: `M0 0L${at(k)}L${at(k + 1)}Z`, shade: 0.015 + 0.012 * k };
});

/**
 * The way in: a closed camera shutter, already turning, that spins open on the site. No counter and no question —
 * it opens when the scene is ready or after MAX_WAIT, whichever comes first, so a slow phone is never held outside.
 * Opening sets `started` (camera intro drift + hero reveal). Rendered on the server so it covers first paint.
 * Browsers only allow audio after a gesture: a visitor who had sound on gets it back on their first tap or key.
 */
export default function Intro() {
  const { t, company } = useLocale();
  const root = useRef<HTMLDivElement>(null);
  const closed = useRef<SVGSVGElement>(null);
  const spin = useRef<SVGGElement>(null);
  const field = useRef<SVGPathElement>(null);
  const blades = useRef<SVGPathElement>(null);
  const rim = useRef<SVGPathElement>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (savedSound() !== 'on') return;
    const events = ['pointerup', 'keydown'] as const;
    const off = () => events.forEach((e) => window.removeEventListener(e, resume));
    const resume = (e: Event) => {
      off();
      // The toggle handles its own click.
      if (!(e.target as Element).closest?.('[data-sound-toggle]')) setSound(true);
    };
    events.forEach((e) => window.addEventListener(e, resume));
    return off;
  }, []);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).has('shot')) {
      setDone(true);
      return;
    }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let tl: gsap.core.Timeline | null = null;
    let left = false;
    let frame = 0;
    let wait = 0;
    const mounted = performance.now();

    const open = () => {
      tl = gsap.timeline({ onComplete: () => setDone(true) });
      if (reduced) {
        tl.to(root.current, { autoAlpha: 0, duration: 0.6, ease: 'power1.out' });
        return;
      }
      const w = window.innerWidth;
      const h = window.innerHeight;
      // The iris opens on the hero word (the viewport centre on other pages).
      const title = document.getElementById('hero-title')?.getBoundingClientRect();
      const tx = title ? title.left + title.width / 2 : -1;
      const ty = title ? title.top + title.height / 2 : -1;
      const onScreen = title && title.height > 0 && tx > 0 && tx < w && ty > 0 && ty < h;
      const cx = onScreen ? tx : w / 2;
      const cy = onScreen ? ty : h / 2;
      // Fully open = the polygon's inner circle clears the farthest corner.
      const far = Math.max(Math.hypot(cx, cy), Math.hypot(w - cx, cy), Math.hypot(cx, h - cy), Math.hypot(w - cx, h - cy));
      const R = (far / Math.cos(Math.PI / IRIS.blades)) * 1.04;
      // Carry on from where the closed lens had turned to.
      const m = new DOMMatrix(getComputedStyle(spin.current!).transform);
      const from = Math.atan2(m.b, m.a);
      const iris = { p: 0 };
      const draw = () => {
        const d = irisPaths(cx, cy, iris.p * R, from + iris.p * IRIS.turn, w, h);
        field.current!.setAttribute('d', d.field);
        blades.current!.setAttribute('d', d.blades);
        rim.current!.setAttribute('d', d.rim);
        // The seams and the lit rim fade as the blades leave the frame.
        const edge = 1 - gsap.utils.clamp(0, 1, (iris.p - 0.55) / 0.4);
        blades.current!.style.opacity = String(edge);
        rim.current!.style.opacity = String(edge * Math.min(1, iris.p * 6) * 0.6);
      };
      draw();
      // From here the SVG field is the black; same frame, so nothing flashes.
      closed.current!.style.display = 'none';
      root.current!.style.backgroundColor = 'transparent';
      sound.shutter();
      tl.to(iris, { p: 1, duration: IRIS.duration, ease: 'power3.inOut', onUpdate: draw });
    };

    const leave = () => {
      if (left) return;
      left = true;
      unsub();
      window.clearTimeout(cap);
      performance.mark('scene-started');
      if (!useStore.getState().started) useStore.setState({ started: true, startedAt: performance.now() / 1000 });
      open();
    };
    // Deferred: never run reveals from inside a store update.
    const tryLeave = () => {
      const s = useStore.getState();
      if (wait || (!s.assetsLoaded && s.webgl !== false)) return;
      wait = window.setTimeout(() => (frame = requestAnimationFrame(leave)), Math.max(0, MIN_WAIT - (performance.now() - mounted)));
    };
    const unsub = useStore.subscribe(tryLeave);
    const cap = window.setTimeout(leave, MAX_WAIT);
    tryLeave();

    return () => {
      unsub();
      window.clearTimeout(cap);
      window.clearTimeout(wait);
      cancelAnimationFrame(frame);
      tl?.kill();
    };
  }, []);

  if (done) return null;

  return (
    <div ref={root} data-intro className="fixed inset-0 z-[60] bg-void">
      <p role="status" className="sr-only">
        {t.loading} {company.name}
      </p>
      <svg
        ref={closed}
        aria-hidden="true"
        viewBox="-100 -100 200 200"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
      >
        <g ref={spin} className="iris-spin">
          {WEDGES.map((w) => (
            <path key={w.d} d={w.d} fill="var(--color-ink)" fillOpacity={w.shade} />
          ))}
          <path d={CLOSED} className="iris-seams" fill="none" strokeWidth={1.25} vectorEffect="non-scaling-stroke" />
          <circle r={22} fill="none" className="iris-rim" strokeOpacity={0.5} strokeWidth={1.25} vectorEffect="non-scaling-stroke" />
        </g>
      </svg>
      <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full">
        <path ref={field} fill="var(--color-void)" fillRule="evenodd" />
        <path ref={blades} className="iris-blades" fill="none" strokeWidth={1} />
        <path ref={rim} className="iris-rim" fill="none" strokeWidth={1.25} strokeLinejoin="round" />
      </svg>
    </div>
  );
}
