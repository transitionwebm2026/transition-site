'use client';

import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import { savedSound, setSound } from '@/lib/audio/control';
import { sound } from '@/lib/audio/engine';
import { COMPANY } from '@/lib/content';
import { getLenis } from '@/lib/scroll';
import { useStore } from '@/lib/store';

gsap.registerPlugin(useGSAP);

/** Safety net: never hold the counter longer than this, even if WebGL stalls (the gate then appears anyway). */
const MAX_WAIT_S = 8;

/** The exit iris: number of blades, how far it turns while opening (rad) and how long it takes (s). */
const IRIS = { blades: 7, turn: 0.95, duration: 1.7 };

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

/**
 * Counter 000 → 100 while the scene compiles, then the sound gate: "Enter with sound" / "Enter without sound"
 * (browsers only allow audio after a user gesture, and the choice is the visitor's). The choice lifts the gate
 * away and opens a camera iris on the scene — centred on the hero word, which comes into focus as the blades
 * clear it — and sets `started` (camera intro drift + hero reveal).
 * No gate with reduced motion or without WebGL: it enters silently, as before. Rendered on the server so it
 * covers first paint.
 */
export default function Preloader() {
  const root = useRef<HTMLDivElement>(null);
  const counter = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const field = useRef<SVGPathElement>(null);
  const blades = useRef<SVGPathElement>(null);
  const rim = useRef<SVGPathElement>(null);
  const withSound = useRef<HTMLButtonElement>(null);
  const withoutSound = useRef<HTMLButtonElement>(null);
  const enter = useRef<(on: boolean) => void>(() => {});
  const [gate, setGate] = useState(false);
  const [done, setDone] = useState(false);

  useGSAP(
    (_, contextSafe) => {
      const s0 = useStore.getState();
      const shot = new URLSearchParams(window.location.search).has('shot');
      if (shot) {
        setDone(true);
        return;
      }
      const reduced = s0.reducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const v = { n: 0 };
      const render = () => {
        if (!counter.current || !bar.current) return;
        counter.current.textContent = String(Math.round(v.n)).padStart(3, '0');
        bar.current.style.transform = `scaleX(${v.n / 100})`;
      };

      /*
       * GSAP nests a context into whichever context is running when one of its context-safe functions is called.
       * Store updates can fire while another component's useGSAP callback runs, so nothing context-safe here is
       * ever called from a store subscriber (it's deferred a frame), and `started` — whose subscribers call their
       * own context-safe reveals — is set outside any context. Otherwise this context ends up inside a page's and
       * is reverted with it on navigation (dead refs, recursive contexts).
       */
      const animateOut = contextSafe!(() => {
        const tl = gsap.timeline({ onComplete: () => setDone(true) });
        if (reduced) {
          tl.to(root.current, { autoAlpha: 0, duration: 0.6, ease: 'power1.out' });
          return;
        }
        tl.to('[data-pre-rise]', { yPercent: -110, autoAlpha: 0, duration: 0.6, ease: 'power3.in', stagger: 0.03 });
        tl.to('[data-pre-bar]', { autoAlpha: 0, duration: 0.4, ease: 'power1.out' }, 0);

        // The iris opens on the hero word (the viewport centre on other pages).
        const iris = { p: 0, cx: 0, cy: 0, R: 0, w: 0, h: 0 };
        const draw = () => {
          const { field: fd, blades: bd, rim: rd } = irisPaths(iris.cx, iris.cy, iris.p * iris.R, iris.p * IRIS.turn, iris.w, iris.h);
          field.current!.setAttribute('d', fd);
          blades.current!.setAttribute('d', bd);
          rim.current!.setAttribute('d', rd);
          // The seams and the lit rim fade as the blades leave the frame.
          const edge = 1 - gsap.utils.clamp(0, 1, (iris.p - 0.55) / 0.4);
          blades.current!.style.opacity = String(edge);
          rim.current!.style.opacity = String(edge * Math.min(1, iris.p * 6) * 0.6);
        };
        tl.call(
          () => {
            const w = window.innerWidth;
            const h = window.innerHeight;
            // Not on screen (another page, or a deep link to the ring) → the middle of the screen.
            const t = document.getElementById('hero-title')?.getBoundingClientRect();
            const tx = t ? t.left + t.width / 2 : -1;
            const ty = t ? t.top + t.height / 2 : -1;
            const onScreen = t && t.height > 0 && tx > 0 && tx < w && ty > 0 && ty < h;
            const cx = onScreen ? tx : w / 2;
            const cy = onScreen ? ty : h / 2;
            // Fully open = the polygon's inner circle clears the farthest corner.
            const far = Math.max(Math.hypot(cx, cy), Math.hypot(w - cx, cy), Math.hypot(cx, h - cy), Math.hypot(w - cx, h - cy));
            Object.assign(iris, { cx, cy, w, h, R: (far / Math.cos(Math.PI / IRIS.blades)) * 1.04 });
            draw();
            // From here the SVG field is the black; same frame, so nothing flashes.
            root.current!.style.backgroundColor = 'transparent';
            sound.shutter();
          },
          undefined,
          '-=0.25',
        );
        tl.to(iris, { p: 1, duration: IRIS.duration, ease: 'power3.inOut', onUpdate: draw }, '>');
      });
      let left = false;
      const leave = () => {
        if (left) return;
        left = true;
        getLenis()?.start();
        performance.mark('scene-started');
        useStore.setState({ started: true, startedAt: performance.now() / 1000 });
        animateOut();
      };

      let ready = false;
      let scheduled = false;
      const onReady = contextSafe!(() => {
        if (ready) return;
        ready = true;
        unsub();
        timeout.kill();
        fill.kill();
        gsap.to(v, {
          n: 100,
          duration: 0.45,
          ease: 'power2.out',
          onUpdate: render,
          onComplete: () => {
            const s = useStore.getState();
            if (reduced || s.webgl === false || s.tier === 0) {
              leave();
              return;
            }
            performance.mark('scene-gate');
            getLenis()?.stop();
            setGate(true);
          },
        });
      });

      // The visitor's choice — runs inside their click, which is what lets the audio start.
      enter.current = (on: boolean) => {
        setSound(on);
        leave();
      };

      // Deferred a frame: this also runs from store updates (see above).
      let disposed = false;
      const readyNextFrame = () => requestAnimationFrame(() => !disposed && onReady());
      const tryReady = () => {
        if (ready || scheduled) return;
        const s = useStore.getState();
        if (!fill.isActive() && (s.assetsLoaded || s.tier === 0)) {
          scheduled = true;
          readyNextFrame();
        }
      };
      const fill = gsap.to(v, { n: 88, duration: reduced ? 0.6 : 1.9, ease: 'power2.inOut', onUpdate: render, onComplete: tryReady });
      const unsub = useStore.subscribe(tryReady);
      const timeout = gsap.delayedCall(MAX_WAIT_S, readyNextFrame);
      return () => {
        disposed = true;
        unsub();
        timeout.kill();
      };
    },
    { scope: root },
  );

  // Gate entrance (GSAP, not a CSS animation: a filled CSS animation would override the exit tween), then focus
  // the visitor's previous choice (sound on by default) so Enter / Space picks it.
  useEffect(() => {
    if (!gate) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // opacity, not autoAlpha: a visibility-hidden button can't take the focus below.
    const tween = gsap.from(root.current!.querySelectorAll('[data-gate]'), {
      yPercent: reduced ? 0 : 60,
      opacity: 0,
      duration: reduced ? 0.3 : 0.9,
      ease: 'expo.out',
      stagger: 0.08,
    });
    (savedSound() === 'off' ? withoutSound : withSound).current?.focus({ preventScroll: true });
    return () => void tween.kill();
  }, [gate]);

  if (done) return null;

  const label = 'font-mono text-[11px] tracking-[0.35em] uppercase';

  return (
    <div
      ref={root}
      className="fixed inset-0 z-[60] flex flex-col justify-between bg-void px-[clamp(1rem,5vw,5rem)] py-[clamp(1.25rem,5vh,3rem)]"
    >
      {/* The exit iris (empty until the exit; see irisPaths). */}
      <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full">
        <path ref={field} fill="var(--color-void)" fillRule="evenodd" />
        <path ref={blades} className="iris-blades" fill="none" strokeWidth={1} />
        <path ref={rim} className="iris-rim" fill="none" strokeWidth={1.25} strokeLinejoin="round" />
      </svg>

      <p role="status" className="sr-only">
        {gate ? `${COMPANY.name} is ready. Choose how to enter.` : `Loading ${COMPANY.name}`}
      </p>

      <div className="overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img data-pre-rise src="/brand/mark-1024.png" alt="" width={1024} height={614} className="h-7 w-auto opacity-90" />
      </div>

      <div className="flex flex-col-reverse gap-10 md:flex-row md:items-end md:justify-between md:gap-6">
        {/* The gate is laid out from the start (hidden) so nothing shifts when it appears. */}
        <div className="relative">
          <div
            role="group"
            aria-label="Enter the site"
            aria-hidden={!gate}
            inert={!gate}
            className={`flex flex-col gap-6 ${gate ? '' : 'invisible'}`}
          >
            <p data-pre-rise data-gate className={`${label} text-muted`}>
              Best experienced with sound
            </p>
            <div className="flex flex-wrap items-center gap-x-10 gap-y-5">
              <button
                ref={withSound}
                data-pre-rise
                data-gate
                data-enter="on"
                type="button"
                onClick={() => enter.current(true)}
                className={`${label} group flex items-center gap-3 text-ink`}
              >
                <span aria-hidden="true" className="sound-bars is-on text-amber">
                  <i />
                  <i />
                  <i />
                  <i />
                </span>
                Enter with sound
                <span aria-hidden="true" className="h-px w-8 bg-amber transition-all duration-300 group-hover:w-14" />
              </button>
              <button
                ref={withoutSound}
                data-pre-rise
                data-gate
                data-enter="off"
                type="button"
                onClick={() => enter.current(false)}
                className={`${label} text-muted transition-colors hover:text-ink`}
              >
                Enter without sound
              </button>
            </div>
          </div>
          {!gate && (
            <div className="absolute bottom-0 left-0 overflow-hidden">
              <p data-pre-rise className={`${label} whitespace-nowrap text-muted`}>
                Tuning the signal
              </p>
            </div>
          )}
        </div>
        <div className="overflow-hidden">
          <span
            ref={counter}
            data-pre-rise
            className="display-wide block text-[clamp(4rem,14vw,12rem)] leading-[0.82] font-semibold tabular-nums"
          >
            000
          </span>
        </div>
      </div>

      <div data-pre-bar className="absolute inset-x-0 bottom-0 h-px bg-line">
        <div ref={bar} className="h-full origin-left scale-x-0 bg-amber" />
      </div>
    </div>
  );
}
