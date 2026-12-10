import { gsap } from 'gsap';
import { createRandom } from '@/lib/random';

/**
 * "Exposure" — the hero word, letter by letter, as light finding focus (the brief's long exposure; the tagline's
 * "every signal, one focus").
 *
 * Each letter is a solid ivory core plus three tinted light copies (amber, rose, cool blue) blended additively.
 * - Reveal: the copies start scattered, enlarged and blurred, and converge centre-out; where they overlap they add
 *   up to white, so each letter flares as it locks into focus, then the ivory core settles in.
 * - Pointer (fine pointers only): letters near the cursor drift slightly out of focus, splitting into their colours.
 * - Idle: every few seconds one letter glitches out of register and back (the brief's rose/teal fringe).
 * - Scroll: the word splits into its colours and dissolves as the icons explode (without blur or blending: those
 *   are redrawn every frame over the moving canvas, which cost frames).
 *
 * One owner writes the styles (a GSAP ticker callback); tweens only move plain numbers. Nothing is written on a
 * frame where nothing changed.
 */

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** Hermite step from a to b (a > b inverts it). */
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const quartOut = (t: number) => 1 - Math.pow(1 - t, 4);
const f2 = (n: number) => (Math.abs(n) < 0.005 ? '0' : n.toFixed(2));

/** Tuning knobs (lengths are in multiples of the font size). */
export const EXPOSURE = {
  /** Reveal length of one letter (s) and the centre-out stagger per letter of distance from the middle. */
  duration: 2.1,
  stagger: 0.075,
  jitter: 0.05,
  /** Scatter of the light copies at the start: distance, extra scale, tilt (deg), blur (px at blurScale 1). */
  scatter: [0.2, 0.42] as const,
  scale: [0.18, 0.4] as const,
  tilt: 18,
  blur: 16,
  /**
   * Opacity of each light copy: `dim` while scattered (overlaps stay coloured), `flare` once aligned (three at
   * this level add up to white) — focused light is brighter.
   */
  dim: 0.45,
  flare: 0.8,
  /** Warm halo (px of extra blur on the amber copy) as each letter locks into focus. */
  halo: 10,
  /** Pointer: radius of influence and how far the copies split. */
  hoverRadius: 1.1,
  hoverSplit: 0.1,
  /** Idle glitch: seconds between two, and how far a letter slips. */
  blipEvery: [6, 11] as const,
  blip: 0.75,
  /** Scroll exit: how far the copies fly apart and how much the word widens. */
  outSpread: 1.3,
  outWiden: 0.07,
  /** Opacity of each copy as the word leaves (blended normally then, so three copies stack rather than add up). */
  outAlpha: 0.42,
};

type Ghost = { el: HTMLElement; dx: number; dy: number; tilt: number; scale: number };
type Letter = {
  el: HTMLElement;
  core: HTMLElement;
  ghosts: Ghost[];
  /** Distance from the middle of the word, in letters (signed). */
  offset: number;
  intro: number;
  hover: number;
  hoverTo: number;
  awayX: number;
  awayY: number;
  blip: number;
  live: boolean;
};

export type Exposure = {
  /** Adds the converge-into-focus reveal to `tl`, starting at `at`. */
  reveal: (tl: gsap.core.Timeline, at?: number) => void;
  /** Scroll exit: 0 = in focus, 1 = dissolved. */
  setOut: (p: number) => void;
  destroy: () => void;
};

export function createExposure(root: HTMLElement, opts: { blurScale?: number; pointer?: boolean; idle?: boolean } = {}): Exposure {
  const blurScale = opts.blurScale ?? 1;
  const els = Array.from(root.querySelectorAll<HTMLElement>('[data-letter]'));
  const letters: Letter[] = els.map((el, i) => {
    const r = createRandom(0x7a11 + i * 7919);
    const base = r.next() * Math.PI * 2;
    const ghostEls = Array.from(el.querySelectorAll<HTMLElement>('[data-ghost]'));
    const ghosts = ghostEls.map((g, j) => {
      // Spread evenly round the letter (with some play) so the copies never pile up on one side.
      const a = base + (j * Math.PI * 2) / ghostEls.length + r.range(-0.45, 0.45);
      const d = r.range(EXPOSURE.scatter[0], EXPOSURE.scatter[1]);
      return {
        el: g,
        dx: Math.cos(a) * d,
        dy: Math.sin(a) * d * 0.75,
        tilt: r.range(-1, 1) * EXPOSURE.tilt,
        scale: r.range(EXPOSURE.scale[0], EXPOSURE.scale[1]),
      };
    });
    return {
      el,
      core: el.querySelector<HTMLElement>('[data-core]')!,
      ghosts,
      offset: i - (els.length - 1) / 2,
      intro: 0,
      hover: 0,
      hoverTo: 0,
      awayX: 0,
      awayY: 0,
      blip: 0,
      live: false,
    };
  });

  let fs = 100;
  let out = 0;
  let dirty = true;
  let revealed = false;
  let hidden = false;

  const measure = () => {
    fs = parseFloat(getComputedStyle(root).fontSize) || 100;
    dirty = true;
  };
  measure();

  /* Pointer */
  const pointer = { x: -1e4, y: -1e4, inside: false, dirty: false };
  const fine = opts.pointer !== false && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.inside = true;
    pointer.dirty = true;
  };
  const onLeave = (e: PointerEvent) => {
    if (e.relatedTarget) return;
    pointer.inside = false;
    pointer.dirty = true;
  };
  const onScroll = () => (pointer.dirty = true);
  if (fine) {
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  const aimPointer = () => {
    pointer.dirty = false;
    const on = fine && pointer.inside && revealed && out < 0.02;
    const R = fs * EXPOSURE.hoverRadius;
    for (const L of letters) {
      if (!on) {
        L.hoverTo = 0;
        continue;
      }
      const b = L.el.getBoundingClientRect();
      const dx = b.left + b.width / 2 - pointer.x;
      const dy = (b.top + b.height / 2 - pointer.y) * 1.25;
      const d = Math.hypot(dx, dy);
      L.hoverTo = smooth(R, R * 0.15, d);
      L.awayX = d > 1 ? dx / d : 0;
      L.awayY = d > 1 ? dy / d : 0;
    }
  };

  /* Idle glitch */
  let blipCall: gsap.core.Tween | null = null;
  const scheduleBlip = () => {
    if (opts.idle === false) return;
    blipCall?.kill();
    blipCall = gsap.delayedCall(gsap.utils.random(EXPOSURE.blipEvery[0], EXPOSURE.blipEvery[1]), () => {
      const busy = out > 0.02 || document.hidden || letters.some((L) => L.hover > 0.05);
      if (!busy) {
        const L = letters[Math.floor(Math.random() * letters.length)];
        gsap
          .timeline({ onUpdate: () => void (dirty = true) })
          .to(L, { blip: EXPOSURE.blip, duration: 0.09, ease: 'power2.out' })
          .to(L, { blip: 0, duration: 1.1, ease: 'expo.out' });
      }
      scheduleBlip();
    });
  };

  /* The one writer */
  const write = (L: Letter) => {
    const scatter = 1 - quartOut(L.intro);
    const h = Math.min(1, L.hover + L.blip);
    const t = L.intro;
    const flare = EXPOSURE.dim + (EXPOSURE.flare - EXPOSURE.dim) * (1 - scatter);
    const ghostAlpha = Math.min(
      0.85,
      flare * smooth(0, 0.1, t) * (1 - smooth(0.42, 0.85, t)) +
        0.5 * h +
        EXPOSURE.outAlpha * smooth(0, 0.2, out) * (1 - smooth(0.3, 0.85, out)),
    );
    const coreAlpha = smooth(0.22, 0.6, t) * (1 - 0.3 * h) * (1 - smooth(0.05, 0.6, out));
    const spread = scatter + EXPOSURE.hoverSplit * h + EXPOSURE.outSpread * Math.pow(out, 1.3);
    // Leaving on scroll there is no blur: filtering thirty layers every frame over the canvas dropped frames.
    const blur = scatter * EXPOSURE.blur * blurScale;
    const halo = EXPOSURE.halo * smooth(0.22, 0.42, t) * (1 - smooth(0.48, 0.8, t)) * blurScale;
    const grow = scatter + out * 0.6;

    const live = scatter > 0.001 || h > 0.001 || (out > 0 && out < 1);
    if (live !== L.live) {
      L.live = live;
      L.el.classList.toggle('is-live', live);
    }

    L.el.style.transform = out > 0 ? `translate3d(${f2(L.offset * out * EXPOSURE.outWiden * fs)}px,${f2(-out * 0.05 * fs)}px,0)` : '';
    L.core.style.opacity = f2(coreAlpha);
    L.ghosts.forEach((g, j) => {
      const x = (g.dx * spread + L.awayX * 0.05 * L.hover) * fs;
      const y = (g.dy * spread + L.awayY * 0.05 * L.hover) * fs;
      // The first (amber) copy doubles as the halo when the letter locks.
      const b = blur + (j === 0 ? halo : 0);
      g.el.style.transform = `translate3d(${f2(x)}px,${f2(y)}px,0) rotate(${f2(g.tilt * scatter)}deg) scale(${f2(1 + g.scale * grow)})`;
      g.el.style.opacity = f2(ghostAlpha);
      g.el.style.filter = b > 0.1 ? `blur(${f2(b)}px)` : '';
    });
  };

  const tick = (_time: number, deltaMs: number) => {
    const dt = Math.min(deltaMs / 1000, 0.05);
    if (pointer.dirty) aimPointer();
    let settling = false;
    for (const L of letters) {
      if (L.hover === L.hoverTo) continue;
      L.hover += (L.hoverTo - L.hover) * (1 - Math.exp(-dt * (L.hoverTo > L.hover ? 9 : 4.5)));
      if (Math.abs(L.hoverTo - L.hover) < 0.002) L.hover = L.hoverTo;
      settling = true;
    }
    if (!dirty && !settling) return;
    dirty = false;
    const hide = out >= 1;
    if (hide !== hidden) {
      hidden = hide;
      root.style.visibility = hide ? 'hidden' : '';
    }
    if (!hide) for (const L of letters) write(L);
  };
  gsap.ticker.add(tick);

  const ro = new ResizeObserver(measure);
  ro.observe(root);

  return {
    reveal(tl, at = 0) {
      const r = createRandom(0x5eed);
      let last = 0;
      for (const L of letters) {
        L.intro = 0;
        const delay = Math.abs(L.offset) * EXPOSURE.stagger + r.next() * EXPOSURE.jitter;
        last = Math.max(last, delay);
        tl.to(L, { intro: 1, duration: EXPOSURE.duration, ease: 'none', onUpdate: () => void (dirty = true) }, at + delay);
      }
      // The pointer and the idle glitch only take over once every letter has settled.
      tl.call(
        () => {
          revealed = true;
          pointer.dirty = true;
          scheduleBlip();
        },
        undefined,
        at + last + EXPOSURE.duration * 0.9,
      );
      dirty = true;
    },
    setOut(p) {
      const v = clamp01(p);
      if (v === out) return;
      out = v;
      // Plain compositing while the word leaves (globals.css).
      root.classList.toggle('is-leaving', v > 0);
      dirty = true;
      pointer.dirty = true;
    },
    destroy() {
      gsap.ticker.remove(tick);
      blipCall?.kill();
      ro.disconnect();
      if (fine) {
        window.removeEventListener('pointermove', onMove);
        document.documentElement.removeEventListener('pointerleave', onLeave);
        window.removeEventListener('scroll', onScroll);
      }
    },
  };
}
