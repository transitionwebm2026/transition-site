/**
 * The score: what sounds when along the journey, as data + one per-frame update (like lib/timeline.ts for the
 * picture). Continuous layers follow the scroll; events fire when the journey crosses a moment going forward.
 */
import { useStore } from '../store';
import { ASSEMBLE, DIVE, EXPLODE, RING, VISIBILITY, assembleProgress, ramp, windowAlpha } from '../timeline';
import { sound } from './engine';
import { soundCues } from './events';

export const SCORE = {
  /**
   * Bed levels (layer gains). Beds sit low — about −26 dBFS RMS — so the one-shot moments (explosion, logo,
   * flash) stand out; scripts/sound-check.mjs keeps them in range.
   */
  level: { space: 0.16, pad: 0.14, rush: 0.3, moon: 0.14 },
  /** Space drone: full in space, gone by the end of the dive. */
  spaceOut: [0.44, 0.52] as const,
  /** Scroll speed (progress per second) that fully opens the "solar wind". */
  windSpeed: 0.08,
  /** Logo pad: rises with the assembly, holds lower once formed, fades as the dive starts. */
  padHold: 0.35,
  padOut: [0.41, 0.47] as const,
  /** Moments that fire once when crossed going forward. */
  boomAt: EXPLODE.start,
  logoAt: ASSEMBLE.end,
  flashAt: DIVE.flashExpand[0],
  arriveAt: RING.start - 0.002,
  /** Icon fly-by whooshes: at most one per interval, only clearly close ones. */
  whoosh: { interval: 1.6, minStrength: 0.35 },
  /** Distant star notes in space, every few seconds. */
  twinkle: [2.5, 6] as const,
  /** A progress jump bigger than this in one frame is a cut (deep link, snap), not a pass — no events. */
  maxStep: 0.12,
};

const crossed = (from: number, to: number, at: number) => from < at && to >= at;

const state = {
  p: -1,
  snapId: -1,
  ring: -1,
  hovered: -1,
  mode: '' as string,
  speed: 0,
  /** Time since the beds were last steered (they are updated ~20×/s, not every frame). */
  sinceBeds: 1,
  lastWhoosh: 0,
  nextTwinkle: 0,
  cooldown: { boom: 0, logo: 0, flash: 0, arrive: 0 },
};

/** Called every frame by <SoundDirector />. Costs nothing while sound is off. */
export function updateScore(dt: number) {
  if (!sound.active) {
    soundCues.passes.length = 0;
    state.p = -1;
    return;
  }
  const s = useStore.getState();
  const p = s.progress;
  const t = sound.now;
  const service = s.mode === 'service';

  // First active frame (just enabled, or back from a hidden tab): adopt the current state silently.
  if (state.p < 0) {
    Object.assign(state, { p, snapId: s.snapId, ring: s.ringIndex, hovered: s.hovered, mode: s.mode, nextTwinkle: t + 2 });
  }

  const step = p - state.p;
  const cut = s.snapId !== state.snapId || Math.abs(step) > SCORE.maxStep;
  state.speed += (Math.abs(step) / Math.max(dt, 1e-3) - state.speed) * Math.min(1, dt * 4);

  /* Continuous layers — steered ~20×/s (their own smoothing hides the steps; fewer automation events for the audio thread). */
  const space = service ? 0 : 1 - ramp(p, SCORE.spaceOut);
  state.sinceBeds += dt;
  if (state.sinceBeds >= 0.05) {
    state.sinceBeds = 0;
    const wind = Math.min(1, state.speed / SCORE.windSpeed);
    sound.set('space', space * SCORE.level.space, { windFreq: 320 + wind * 1500, windGain: 0.1 + wind * 0.3 });

    const a = assembleProgress(p);
    const pad = service ? 0 : (a < 1 ? Math.sin(Math.min(a, 0.999) * Math.PI * 0.5) : SCORE.padHold) * (1 - ramp(p, SCORE.padOut));
    sound.set('pad', pad * SCORE.level.pad, { cutoff: 300 + a * 2300 });

    const warp = service ? 0 : windowAlpha(p, DIVE.warp);
    const dive = ramp(p, [0.46, 0.53]);
    sound.set('rush', warp * SCORE.level.rush, { cutoff: 250 + dive * 3200, pitch: 70 + dive * 190 });

    sound.set('moon', (service ? 1 : windowAlpha(p, VISIBILITY.inner)) * SCORE.level.moon);
  }

  /* Events crossing the journey going forward. */
  if (!cut && !service && step > 0) {
    const c = state.cooldown;
    if (crossed(state.p, p, SCORE.boomAt) && t > c.boom) {
      sound.boom();
      c.boom = t + 4;
    }
    if (crossed(state.p, p, SCORE.logoAt) && t > c.logo) {
      sound.logoHit();
      c.logo = t + 4;
    }
    if (crossed(state.p, p, SCORE.flashAt) && t > c.flash) {
      sound.flash();
      c.flash = t + 4;
    }
    if (crossed(state.p, p, SCORE.arriveAt) && t > c.arrive) {
      sound.arrive();
      c.arrive = t + 4;
    }
  }

  // A new hologram in front (scrolling, buttons or keyboard) — inside the ring only.
  if (!service && s.ringIndex !== state.ring && p >= RING.start - 0.005 && !cut) sound.snap(s.ringIndex);

  if (s.hovered >= 0 && s.hovered !== state.hovered) sound.hover();
  if (s.mode !== state.mode && state.mode !== '') sound.travel(service ? 'in' : 'out');

  // Icons flying past: keep the strongest, at most one whoosh per interval.
  if (soundCues.passes.length) {
    const best = soundCues.passes.reduce((b, e) => (e.strength > b.strength ? e : b));
    soundCues.passes.length = 0;
    if (best.strength >= SCORE.whoosh.minStrength && t - state.lastWhoosh > SCORE.whoosh.interval) {
      sound.whoosh(best.pan, best.strength);
      state.lastWhoosh = t;
    }
  }

  if (!service && space > 0.5 && t > state.nextTwinkle) {
    sound.twinkle();
    state.nextTwinkle = t + SCORE.twinkle[0] + Math.random() * (SCORE.twinkle[1] - SCORE.twinkle[0]);
  }

  Object.assign(state, { p, snapId: s.snapId, ring: s.ringIndex, hovered: s.hovered, mode: s.mode });
}
