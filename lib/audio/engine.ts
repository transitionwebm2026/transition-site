/**
 * Generative sound for the journey — synthesised with the Web Audio API, no audio files (placeholder until the
 * client's own sound design arrives). This module is the instrument; `score.ts` decides what plays when.
 *
 * Graph: voices → master gain → compressor → speakers, with a send into a generated reverb (the sense of space).
 * Continuous layers (space drone, logo pad, warp rush, Moon hum) run at gain 0 until the score raises them.
 * Nothing exists until the visitor opts in: the AudioContext is created inside that click (browsers require a
 * user gesture). Off or tab hidden → the context is suspended, so it costs nothing.
 */

const MASTER = 0.75;
/**
 * One-shots are scheduled this far ahead (s): with the larger 'playback' buffer a start time too close to "now"
 * can land in a block already being rendered, clipping the attack into a click.
 */
const AHEAD = 0.04;
/** Above this many sounding one-shot sources, the small decorative ones (twinkle, whoosh, hover) are skipped. */
const BUSY = 24;
/** A major pentatonic, used for every melodic event so they always agree. */
const PENTA = [440, 493.88, 554.37, 659.25, 739.99];

type Layer = { level: GainNode; params: Record<string, AudioParam>; last: Record<string, number> };

/** QA only (`?debug` / `?shot`): events fired and the output level, read by scripts/sound-check.mjs. */
type SoundDebug = {
  state: () => string;
  events: { name: string; t: number }[];
  rms: () => number;
  /** RMS as a laptop or phone speaker would play it (nothing below ~300 Hz, 36 dB/oct). */
  rmsSmall: () => number;
  /** Largest absolute sample in the last analysis window (≥ 1 would clip). */
  peak: () => number;
  /** Output power right now per band, in dB: low < 150 Hz, body 150 Hz–1 kHz, high > 2 kHz (hiss, crackle). */
  bands: () => { low: number; body: number; high: number };
  /** Fire a one-shot directly (to measure it in isolation). */
  play: (name: 'boom' | 'logoHit' | 'flash' | 'arrive' | 'travelIn' | 'shutter') => void;
};
declare global {
  interface Window {
    __sound?: SoundDebug;
  }
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private send!: GainNode;
  private noise!: AudioBuffer;
  private layers: Record<'space' | 'pad' | 'rush' | 'moon', Layer> | null = null;
  private wanted = false;
  private hidden = false;
  private ducked = false;
  private debug: SoundDebug | null = null;

  /** True while sound is audible: the score skips all work otherwise. */
  get active() {
    return this.wanted && !this.hidden && this.ctx !== null;
  }

  private log(name: string) {
    if (!this.debug) return;
    this.debug.events.push({ name, t: Math.round(this.now * 1000) / 1000 });
    if (this.debug.events.length > 64) this.debug.events.shift();
  }

  get now() {
    return this.ctx?.currentTime ?? 0;
  }

  /** Call from a user gesture (click / key) the first time. */
  enable() {
    this.wanted = true;
    if (!this.ctx) this.build();
    if (this.hidden) return;
    void this.ctx!.resume();
    this.fade(this.ducked ? 0 : MASTER, 1.4);
  }

  /** Steps back (silent) while a video is being heard, and returns after. */
  duck(on: boolean) {
    if (on === this.ducked) return;
    this.ducked = on;
    if (this.wanted && !this.hidden && this.ctx) this.fade(on ? 0 : MASTER, 0.5);
  }

  disable() {
    this.wanted = false;
    this.sleep();
  }

  /**
   * Dev hot reload: when this module is re-evaluated after an edit, the new engine takes over from the old one —
   * the old context is closed (otherwise its beds keep playing, frozen, while nothing drives them) and the new
   * one starts if sound was on. Never happens in production.
   */
  takeOver(previous: SoundEngine) {
    const wasOn = previous.wanted;
    previous.wanted = false;
    previous.detach?.();
    void previous.ctx?.close();
    if (!wasOn) return;
    this.enable();
    // The page has been interacted with, so browsers normally allow this; if not, the next click resumes it.
    if (this.ctx?.state !== 'running') {
      const resume = () => this.wanted && void this.ctx?.resume();
      addEventListener('pointerdown', resume, { once: true });
      addEventListener('keydown', resume, { once: true });
    }
  }

  private detach: (() => void) | null = null;

  private sleep() {
    if (!this.ctx) return;
    this.fade(0, 0.35);
    // Suspend once faded: an idle context still runs its graph.
    window.setTimeout(() => {
      if ((!this.wanted || this.hidden) && this.ctx?.state === 'running') void this.ctx.suspend();
    }, 450);
  }

  private fade(value: number, seconds: number) {
    const g = this.master.gain;
    const t = this.ctx!.currentTime;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(value, t + seconds);
  }

  /* ---------------------------------------------------------------- graph */

  private build() {
    // 'playback': a larger buffer, so the audio keeps flowing when the page is busy (WebGL, scrolling) instead of
    // dropping out; the extra ~50 ms of latency is inaudible for ambient sound design.
    const ctx = new AudioContext({ latencyHint: 'playback' });
    this.ctx = ctx;

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 8;
    comp.ratio.value = 4;
    comp.attack.value = 0.005;
    comp.release.value = 0.25;
    comp.connect(ctx.destination);

    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(comp);

    // White noise shared by every noise voice (2 s, looped or sliced at random offsets).
    const len = ctx.sampleRate * 2;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    // Reverb: a generated impulse response (decaying, slowly darkening stereo noise), 2.4 s — long enough for space,
    // short enough to keep the convolution light on the audio thread.
    const rev = ctx.createConvolver();
    const irLen = Math.floor(ctx.sampleRate * 2.4);
    const ir = ctx.createBuffer(2, irLen, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const ch = ir.getChannelData(c);
      let lp = 0;
      for (let i = 0; i < irLen; i++) {
        const t = i / irLen;
        lp += (Math.random() * 2 - 1 - lp) * (0.9 - 0.75 * t);
        ch[i] = lp * Math.pow(1 - t, 2.6);
      }
    }
    rev.buffer = ir;
    this.send = ctx.createGain();
    this.send.gain.value = 0.55;
    this.send.connect(rev);
    rev.connect(this.master);

    this.layers = {
      space: this.buildSpace(),
      pad: this.buildPad(),
      rush: this.buildRush(),
      moon: this.buildMoon(),
    };

    const q = new URLSearchParams(location.search);
    if (q.has('debug') || q.has('shot')) {
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      comp.connect(analyser);
      const buf = new Float32Array(analyser.fftSize);
      const spec = new Float32Array(analyser.frequencyBinCount);
      // "Small speaker": the same output with the bass a laptop or phone can't play removed. Tiny drivers give
      // almost nothing below ~300 Hz and fall off steeply (36 dB/oct here) — a gentler model said a sub-only boom
      // was audible on a laptop when it wasn't.
      const small = ctx.createAnalyser();
      small.fftSize = 2048;
      const hp = [0, 1, 2].map(() => this.filter('highpass', 300, 0.7));
      comp.connect(hp[0]).connect(hp[1]).connect(hp[2]).connect(small);
      const rmsOf = (a: AnalyserNode) => {
        a.getFloatTimeDomainData(buf);
        let sum = 0;
        for (const v of buf) sum += v * v;
        return Math.sqrt(sum / buf.length);
      };
      this.debug = {
        state: () => ctx.state,
        events: [],
        rms: () => rmsOf(analyser),
        rmsSmall: () => rmsOf(small),
        peak: () => {
          analyser.getFloatTimeDomainData(buf);
          let max = 0;
          for (const v of buf) max = Math.max(max, Math.abs(v));
          return max;
        },
        bands: () => {
          analyser.getFloatFrequencyData(spec);
          const hz = ctx.sampleRate / analyser.fftSize;
          const sum = [1e-12, 1e-12, 1e-12];
          for (let i = 1; i < spec.length; i++) {
            const f = i * hz;
            const band = f < 150 ? 0 : f < 1000 ? 1 : f > 2000 ? 2 : -1;
            if (band >= 0) sum[band] += Math.pow(10, spec[i] / 10);
          }
          const db = (p: number) => 10 * Math.log10(p);
          return { low: db(sum[0]), body: db(sum[1]), high: db(sum[2]) };
        },
        play: (name) => (name === 'travelIn' ? this.travel('in') : this[name]()),
      };
      window.__sound = this.debug;
    }

    const onVisibility = () => {
      this.hidden = document.visibilityState === 'hidden';
      if (this.hidden) this.sleep();
      else if (this.wanted) this.enable();
    };
    document.addEventListener('visibilitychange', onVisibility);
    this.detach = () => document.removeEventListener('visibilitychange', onVisibility);
  }

  private layer(send: number): GainNode {
    const ctx = this.ctx!;
    const level = ctx.createGain();
    level.gain.value = 0;
    level.connect(this.master);
    const s = ctx.createGain();
    s.gain.value = send;
    level.connect(s).connect(this.send);
    return level;
  }

  private osc(type: OscillatorType, freq: number, gain: number, to: AudioNode, detune = 0) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    o.detune.value = detune;
    const g = ctx.createGain();
    g.gain.value = gain;
    o.connect(g).connect(to);
    o.start();
    return o;
  }

  private loopNoise(to: AudioNode) {
    const src = this.ctx!.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    src.connect(to);
    src.start(0, Math.random() * 2);
    return src;
  }

  private filter(type: BiquadFilterType, freq: number, q = 0.7) {
    const f = this.ctx!.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    return f;
  }

  /** Deep space: a low A drone that slowly breathes, plus a band of "solar wind" that opens up with scroll speed. */
  private buildSpace(): Layer {
    const ctx = this.ctx!;
    const level = this.layer(0.35);
    const breath = ctx.createGain();
    breath.gain.value = 0.85;
    breath.connect(level);
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.06;
    const lfoAmt = ctx.createGain();
    lfoAmt.gain.value = 0.15;
    lfo.connect(lfoAmt).connect(breath.gain);
    lfo.start();

    // Light on the sub (laptop and phone speakers can't play 55 Hz; headphones would drown in it), with an E3
    // so small speakers still hear the chord.
    const lp = this.filter('lowpass', 650, 0.5);
    lp.connect(breath);
    this.osc('sine', 55, 0.3, lp);
    this.osc('sine', 82.41, 0.2, lp);
    this.osc('triangle', 110, 0.1, lp, -6);
    this.osc('triangle', 110, 0.1, lp, 6);
    this.osc('triangle', 164.81, 0.06, lp);

    const wind = this.filter('bandpass', 320, 0.6);
    const windGain = ctx.createGain();
    windGain.gain.value = 0.1;
    this.loopNoise(wind);
    wind.connect(windGain).connect(level);
    return { level, params: { windFreq: wind.frequency, windGain: windGain.gain }, last: {} };
  }

  /** The logo forming: a warm A add9 pad whose filter opens with the assembly. */
  private buildPad(): Layer {
    const level = this.layer(0.45);
    const lp = this.filter('lowpass', 300, 0.8);
    lp.connect(level);
    for (const f of [110, 164.81, 246.94, 277.18, 329.63]) {
      this.osc('sawtooth', f, 0.045, lp, -7);
      this.osc('sawtooth', f, 0.045, lp, 7);
    }
    return { level, params: { cutoff: lp.frequency }, last: {} };
  }

  /** The dive: a rushing band of noise and a rising tone, both pitched by the warp. */
  private buildRush(): Layer {
    const level = this.layer(0.3);
    const bp = this.filter('bandpass', 250, 1.1);
    this.loopNoise(bp);
    bp.connect(level);
    const tone = this.osc('sine', 70, 0.14, level);
    return { level, params: { cutoff: bp.frequency, pitch: tone.frequency }, last: {} };
  }

  /** On the Moon: near silence — only the low electric hum of the holograms. */
  private buildMoon(): Layer {
    const level = this.layer(0.25);
    const lp = this.filter('lowpass', 480, 0.5);
    lp.connect(level);
    this.osc('sine', 55, 0.3, lp);
    this.osc('sine', 110, 0.12, lp);
    this.osc('sine', 165, 0.05, lp);
    return { level, params: {}, last: {} };
  }

  /* ---------------------------------------------------------------- continuous control (called per frame) */

  /** Smoothly steer a layer parameter; skips tiny changes so the automation timeline stays short. */
  private steer(l: Layer, key: string, param: AudioParam, value: number, tc = 0.15) {
    const prev = l.last[key];
    if (prev !== undefined && Math.abs(prev - value) <= Math.max(1e-4, Math.abs(prev) * 0.01)) return;
    l.last[key] = value;
    param.setTargetAtTime(value, this.ctx!.currentTime, tc);
  }

  set(name: 'space' | 'pad' | 'rush' | 'moon', level: number, params: Record<string, number> = {}) {
    const l = this.layers?.[name];
    if (!l) return;
    this.steer(l, 'level', l.level.gain, level);
    for (const [k, v] of Object.entries(params)) this.steer(l, k, l.params[k], v);
  }

  /* ---------------------------------------------------------------- one-shots */

  private voice(send: number, pan = 0) {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    g.gain.value = 0;
    const p = ctx.createStereoPanner();
    p.pan.value = pan;
    g.connect(p).connect(this.master);
    if (send > 0) {
      const s = ctx.createGain();
      s.gain.value = send;
      p.connect(s).connect(this.send);
    }
    return { gain: g, pan: p };
  }

  /** Attack to `peak`, then an exponential decay to silence. */
  private env(param: AudioParam, t: number, attack: number, peak: number, decay: number) {
    param.setValueAtTime(0, t);
    param.linearRampToValueAtTime(peak, t + attack);
    param.setTargetAtTime(0, t + attack, decay / 4);
  }

  /** One-shot sources currently sounding (see BUSY). */
  private sounding = 0;
  private track(src: AudioScheduledSourceNode) {
    this.sounding++;
    src.onended = () => {
      this.sounding--;
      src.disconnect();
    };
  }
  /** True when the decorative one-shots should step aside. */
  private get busy() {
    return this.sounding > BUSY;
  }

  private tone(type: OscillatorType, f0: number, f1: number, t: number, glide: number, dur: number, to: AudioNode) {
    const o = this.ctx!.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + glide);
    o.connect(to);
    o.start(t);
    o.stop(t + dur);
    this.track(o);
    return o;
  }

  /** A slice of the shared noise (random start, so repeated hits never sound identical). */
  private burst(t: number, dur: number, to: AudioNode) {
    const src = this.ctx!.createBufferSource();
    src.buffer = this.noise;
    src.connect(to);
    const room = Math.max(0, this.noise.duration - dur);
    src.start(t, Math.random() * room, Math.min(dur, this.noise.duration));
    this.track(src);
    return src;
  }

  private softCurve: Float32Array<ArrayBuffer> | null = null;

  /** Gentle tanh saturation: adds harmonics so small speakers (which can't play the sub) still hear the boom. */
  private soft() {
    if (!this.softCurve) {
      const n = 1024;
      const k = 2.2;
      this.softCurve = new Float32Array(n);
      for (let i = 0; i < n; i++) this.softCurve[i] = Math.tanh(k * ((i / (n - 1)) * 2 - 1)) / Math.tanh(k);
    }
    const ws = this.ctx!.createWaveShaper();
    ws.curve = this.softCurve;
    ws.oversample = '2x';
    return ws;
  }

  /**
   * The icons exploding: one deep, muffled boom — round, not noisy. A sub that drops in pitch (soft attack, no
   * click), lightly saturated, and a dull thud of noise kept under ~160 Hz, through a steep 24 dB/oct low-pass;
   * plus a low "whump" body for small speakers; a dark tail in the reverb. No crackle, no hiss.
   */
  boom() {
    if (!this.active) return;
    this.log('boom');
    const ctx = this.ctx!;
    const t = this.now + AHEAD;
    const v = this.voice(0.3);
    v.gain.gain.setValueAtTime(1, t);
    const lp1 = this.filter('lowpass', 380, 0.5);
    const lp2 = this.filter('lowpass', 380, 0.5);
    lp1.connect(lp2).connect(v.gain);

    // Balance: a strong sub would drive the compressor into turning the whole boom down — including the body,
    // which is all a laptop speaker plays. So the sub stays moderate and the body carries the hit.
    const sub = ctx.createGain();
    this.env(sub.gain, t, 0.025, 0.4, 2.4);
    sub.connect(this.soft()).connect(lp1);
    this.tone('sine', 110, 34, t, 0.8, 2.8, sub);

    const thud = ctx.createGain();
    this.env(thud.gain, t, 0.012, 0.35, 0.45);
    const dull = this.filter('lowpass', 160, 0.6);
    dull.connect(thud).connect(lp1);
    this.burst(t, 0.8, dull);

    // Body: a dull "whump" (noise, steeply low-passed, falling 600 → 150 Hz) — the part a laptop or phone
    // speaker can actually play. Still nothing up where hiss and crackle live.
    const whump = ctx.createGain();
    this.env(whump.gain, t, 0.006, 1.6, 0.7);
    const w1 = this.filter('lowpass', 600, 0.6);
    const w2 = this.filter('lowpass', 600, 0.6);
    for (const w of [w1, w2]) {
      w.frequency.setValueAtTime(600, t);
      w.frequency.exponentialRampToValueAtTime(150, t + 0.6);
    }
    w1.connect(w2).connect(whump).connect(v.gain);
    this.burst(t, 1, w1);
  }

  /** The logo formed: a warm chord, a soft low thump and a bell partial, ringing into the reverb. */
  logoHit() {
    if (!this.active) return;
    this.log('logoHit');
    const t = this.now + AHEAD;
    const chord: [number, number][] = [
      [110, 0.2],
      [164.81, 0.13],
      [220, 0.11],
      [277.18, 0.08],
      [329.63, 0.06],
      [440, 0.045],
    ];
    chord.forEach(([f, g], i) => {
      const v = this.voice(0.55, (i / (chord.length - 1)) * 0.8 - 0.4);
      this.env(v.gain.gain, t, 0.015, g, 4);
      this.tone('sine', f, f, t, 0, 5, v.gain);
    });
    const thump = this.voice(0.1);
    this.env(thump.gain.gain, t, 0.005, 0.45, 0.6);
    this.tone('sine', 72, 44, t, 0.35, 0.8, thump.gain);
    const bell = this.voice(0.7, 0.2);
    this.env(bell.gain.gain, t + 0.02, 0.004, 0.035, 2.5);
    this.tone('sine', 1318.5, 1318.5, t, 0, 3, bell.gain);
  }

  /**
   * The entrance iris opening: two soft mechanical ticks (blades releasing), then air rushing in as it opens and a
   * low A blooming under it. Discreet — the master is still fading in from the visitor's click.
   */
  shutter() {
    if (!this.active) return;
    this.log('shutter');
    const t = this.now + AHEAD;
    ([
      [0, 2600, 0.16],
      [0.055, 1700, 0.11],
    ] as const).forEach(([dt, f, g]) => {
      const v = this.voice(0.35);
      const bp = this.filter('bandpass', f, 2.2);
      bp.connect(v.gain);
      this.env(v.gain.gain, t + dt, 0.002, g, 0.06);
      this.burst(t + dt, 0.08, bp);
    });
    const air = this.voice(0.6);
    const bp = this.filter('bandpass', 350, 0.8);
    bp.frequency.setValueAtTime(350, t);
    bp.frequency.exponentialRampToValueAtTime(2600, t + 1.3);
    bp.connect(air.gain);
    air.gain.gain.setValueAtTime(0, t);
    air.gain.gain.linearRampToValueAtTime(0.07, t + 0.75);
    air.gain.gain.setTargetAtTime(0, t + 0.9, 0.3);
    this.burst(t, 2.2, bp);
    const bloom = this.voice(0.5);
    this.env(bloom.gain.gain, t + 0.2, 0.7, 0.07, 2.4);
    this.tone('sine', 110, 110, t + 0.2, 0, 3.4, bloom.gain);
  }

  /** The light flash at the end of the dive: a rising whoosh opening onto a high shimmer. */
  flash() {
    if (!this.active) return;
    this.log('flash');
    const t = this.now + AHEAD;
    const riser = this.voice(0.5);
    const bp = this.filter('bandpass', 300, 0.9);
    bp.frequency.setValueAtTime(300, t);
    bp.frequency.exponentialRampToValueAtTime(6000, t + 0.55);
    bp.connect(riser.gain);
    riser.gain.gain.setValueAtTime(0, t);
    riser.gain.gain.linearRampToValueAtTime(0.32, t + 0.5);
    riser.gain.gain.setTargetAtTime(0, t + 0.55, 0.12);
    this.burst(t, 1.2, bp);
    [880, 1108.73, 1318.51, 1760].forEach((f, i) => {
      const v = this.voice(0.85, i % 2 ? 0.35 : -0.35);
      this.env(v.gain.gain, t + 0.5, 0.02, 0.028, 3);
      this.tone('sine', f, f, t + 0.5, 0, 3.6, v.gain);
    });
  }

  /** Landing on the Moon: a slow, low chord. */
  arrive() {
    if (!this.active) return;
    this.log('arrive');
    const t = this.now + AHEAD;
    [55, 82.41, 110, 164.81].forEach((f, i) => {
      const v = this.voice(0.5, i % 2 ? 0.25 : -0.25);
      this.env(v.gain.gain, t, 0.6, 0.11, 4.5);
      this.tone('sine', f, f, t, 0, 5.5, v.gain);
    });
  }

  /** A hologram comes to the front: one pentatonic note per service. */
  snap(index: number) {
    if (!this.active) return;
    this.log(`snap${index}`);
    const t = this.now + AHEAD;
    const f = PENTA[index % PENTA.length];
    const v = this.voice(0.45);
    this.env(v.gain.gain, t, 0.005, 0.06, 1.4);
    this.tone('sine', f, f, t, 0, 1.8, v.gain);
    const o = this.voice(0.45);
    this.env(o.gain.gain, t, 0.005, 0.02, 1);
    this.tone('triangle', f * 2, f * 2, t, 0, 1.4, o.gain);
  }

  /** Pointer over a hologram: a tiny glassy tick. */
  hover() {
    if (!this.active || this.busy) return;
    this.log('hover');
    const t = this.now + AHEAD;
    const v = this.voice(0.3);
    this.env(v.gain.gain, t, 0.003, 0.025, 0.12);
    this.tone('sine', 2637, 2637, t, 0, 0.2, v.gain);
  }

  /** Into a service: a rising whoosh timed with the route flash; out of one: the same, falling. */
  travel(direction: 'in' | 'out') {
    if (!this.active) return;
    this.log(`travel-${direction}`);
    const t = this.now + AHEAD;
    const v = this.voice(0.5);
    const bp = this.filter('bandpass', direction === 'in' ? 400 : 5000, 1);
    bp.frequency.setValueAtTime(direction === 'in' ? 400 : 5000, t);
    bp.frequency.exponentialRampToValueAtTime(direction === 'in' ? 5000 : 400, t + (direction === 'in' ? 0.9 : 0.7));
    bp.connect(v.gain);
    v.gain.gain.setValueAtTime(0, t);
    // Kept discreet (client: entering a service was too loud) — about −5 dB from the first version.
    v.gain.gain.linearRampToValueAtTime(direction === 'in' ? 0.14 : 0.085, t + (direction === 'in' ? 0.85 : 0.2));
    v.gain.gain.setTargetAtTime(0, t + (direction === 'in' ? 0.9 : 0.25), 0.15);
    this.burst(t, 1.6, bp);
  }

  /** An icon passing close by: a soft doppler-ish whoosh on its side of the stereo field. */
  whoosh(pan: number, strength: number) {
    if (!this.active || this.busy) return;
    this.log(`whoosh${pan < 0 ? 'L' : 'R'}`);
    const t = this.now + AHEAD;
    const v = this.voice(0.25, pan * 0.4);
    v.pan.pan.linearRampToValueAtTime(pan, t + 0.6);
    const bp = this.filter('bandpass', 600, 1.4);
    bp.frequency.setValueAtTime(600, t);
    bp.frequency.exponentialRampToValueAtTime(1900, t + 0.32);
    bp.frequency.exponentialRampToValueAtTime(550, t + 0.7);
    bp.connect(v.gain);
    v.gain.gain.setValueAtTime(0, t);
    v.gain.gain.linearRampToValueAtTime(0.09 * strength, t + 0.3);
    v.gain.gain.linearRampToValueAtTime(0, t + 0.72);
    this.burst(t, 0.8, bp);
  }

  /** A distant star: one high pentatonic note, almost all reverb. */
  twinkle() {
    if (!this.active || this.busy) return;
    this.log('twinkle');
    const t = this.now + AHEAD;
    const f = PENTA[Math.floor(Math.random() * PENTA.length)] * 2;
    const v = this.voice(0.9, Math.random() * 1.4 - 0.7);
    this.env(v.gain.gain, t, 0.006, 0.02, 2.5);
    this.tone('sine', f, f, t, 0, 3, v.gain);
  }
}

export const sound = new SoundEngine();

// Dev hot reload (see takeOver): one live engine per page, whatever the module instance.
const slot = globalThis as { __transitionSound?: SoundEngine };
if (slot.__transitionSound && slot.__transitionSound !== sound) sound.takeOver(slot.__transitionSound);
slot.__transitionSound = sound;
