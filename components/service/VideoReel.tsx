'use client';

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import Link from 'next/link';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { itemPath } from '@/lib/routes';
import { getLenis } from '@/lib/scroll';
import { useStore } from '@/lib/store';
import { useLocale } from '@/lib/useLocale';
import { playVideo } from '@/lib/videoSound';
import type { Category, Video } from '@/lib/work';
import ScrollCue from '../ui/ScrollCue';
import ShareButton from '../ui/ShareButton';
import VideoPlayer from './VideoPlayer';
import VideoPoster, { useVideoPopup } from './VideoPoster';

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** Scroll distance per video, in viewport heights. */
const STEP_VH = 85;
/** Touch: the finger travel (px) that counts as a swipe, and how long the move to the next video takes (s). */
const SWIPE_MIN = 40;
const SWIPE_SECONDS = 0.6;
/**
 * Wheel (see the wheel effect in VideoReel): a pause this long (ms) ends a gesture; the travel (px) a gesture needs
 * before it moves a video (a touchpad's first small deltas, or a brush, do nothing); how long the move takes (s,
 * client: light, no waiting); the least time between two moves by mouse notches (a fast spin is not a jump of ten).
 * Touchpad: a new swipe during the last one's momentum is a rise of the deltas: the newest IMPULSE_SPAN deltas average
 * IMPULSE_RISE × the ones before and at least IMPULSE_MIN_PX, IMPULSE_AFTER_MS or more after the last move.
 */
const WHEEL_GAP_MS = 160;
const WHEEL_MIN = 30;
const WHEEL_SECONDS = 0.42;
const NOTCH_MIN_MS = 180;
/** A mouse notch arrives at least this long (ms) after the event before it; a touchpad's events come every 8–16 ms. */
const NOTCH_APART_MS = 40;
const IMPULSE_SPAN = 4;
const IMPULSE_RISE = 1.8;
const IMPULSE_MIN_PX = 12;
const IMPULSE_AFTER_MS = 250;
const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Where a screen sits, `d` videos away from the one in front: ahead (d > 0) it waits deeper in space, turned and
 * dim; passed (d < 0) it swings off past the camera.
 */
function place(el: HTMLElement, d: number) {
  const ahead = d >= 0;
  const side = Math.round(Number(el.dataset.i)) % 2 ? 1 : -1;
  const a = Math.min(Math.abs(d), 3);
  const x = ahead ? side * a * 16 : -side * a * 78;
  const y = ahead ? -a * 7 : a * 4;
  const z = ahead ? -a * 800 : a * 320;
  const turn = ahead ? -side * a * 24 : side * a * 55;
  const alpha = Math.max(0, ahead ? 1 - a * 0.62 : 1 - a * 1.25);
  el.style.transform = `translate3d(${x}vw, ${y}vh, ${z}px) rotateY(${turn}deg)`;
  el.style.opacity = alpha.toFixed(3);
  el.style.visibility = alpha < 0.01 ? 'hidden' : 'visible';
  el.style.zIndex = String(100 - Math.round(d * 10));
}

function Screen({ inline, ...poster }: React.ComponentProps<typeof VideoPoster> & { inline?: boolean }) {
  return (
    <div className={`reel-screen ${poster.active ? 'is-active' : ''}`}>
      {inline ? (
        <VideoPlayer video={poster.video} index={poster.index} active={poster.active} near={poster.still} />
      ) : (
        <VideoPoster {...poster} />
      )}
    </div>
  );
}

const PHONE = '(max-width: 767px)';
/** Phones (the reel's phone layout, globals.css): the video in front plays right there instead of a play button. */
function usePhone() {
  return useSyncExternalStore(
    (on) => {
      const mq = window.matchMedia(PHONE);
      mq.addEventListener('change', on);
      return () => mq.removeEventListener('change', on);
    },
    () => window.matchMedia(PHONE).matches,
    () => false,
  );
}

/**
 * The video library: the page scroll flies through the videos one by one, each arriving out of depth to the front
 * of the frame, where its play button opens it large. One swipe, or one scroll of the wheel or trackpad, moves exactly
 * one video, and it stops in the middle. On phones the one in front plays where it is (pause and sound buttons on it),
 * and each swipe starts the next. Reduced motion: a plain list.
 */
export default function VideoReel({ videos, category, heading }: { videos: readonly Video[]; category: Category; heading: ReactNode }) {
  const { locale, t } = useLocale();
  const pathOf = (v: Video) => itemPath(locale, 'media-production', category, v.id);
  /** The video's own page, and its link to send. */
  const links = (v: Video) => (
    <div className="reel-actions flex items-center justify-center gap-2">
      <ShareButton path={pathOf(v)} title={v.title[locale]} />
      <Link href={pathOf(v)} className="chip">
        {t.openVideo}
      </Link>
    </div>
  );
  const reduced = useStore((s) => s.reducedMotion);
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const trigger = useRef<ScrollTrigger | null>(null);
  const phone = usePhone();
  const phoneRef = useRef(phone);
  phoneRef.current = phone;

  /** Where the page sits when video `i` is in front. */
  const scrollOf = (i: number) => {
    const st = trigger.current!;
    return st.start + ((st.end - st.start) * i) / Math.max(1, videos.length - 1);
  };
  // Closed on another video (the popup's arrows): the reel goes there too.
  const { show, popup } = useVideoPopup(videos, (i) => {
    if (reduced || i === active) return;
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(scrollOf(i), { immediate: true, force: true });
    else window.scrollTo({ top: scrollOf(i), behavior: 'instant' });
  });

  useGSAP(
    () => {
      if (reduced) return;
      const screens = gsap.utils.toArray<HTMLElement>('[data-i]', root.current);
      const render = (p: number) => {
        const at = p * (videos.length - 1);
        screens.forEach((el, i) => place(el, i - at));
        setActive(Math.round(at));
      };
      const st = ScrollTrigger.create({
        trigger: root.current,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => render(self.progress),
        onRefresh: (self) => render(self.progress),
      });
      trigger.current = st;
      render(st.progress);
    },
    { scope: root, dependencies: [reduced, videos] },
  );

  // Touch: a flick's momentum used to fly past several videos. Inside the reel the finger no longer drags the page;
  // lifting it after a swipe moves to the next (or previous) video. Past the last one the page scrolls as usual.
  useEffect(() => {
    if (reduced || videos.length < 2) return;
    const last = videos.length - 1;
    let start: Touch | null = null;
    /** Whether the reel has taken this touch (null: not decided yet). */
    let mine: boolean | null = null;
    let from = 0;
    let dy = 0;
    let busyUntil = 0;

    const go = (i: number) => {
      busyUntil = performance.now() + SWIPE_SECONDS * 1000;
      if (phoneRef.current) {
        // Phones: the next video starts now, within the swipe (a touchend), so iPhones let it play with sound; the
        // one it replaces stops.
        root.current?.querySelectorAll<HTMLVideoElement>('[data-i] video').forEach((v) => {
          if (v.closest<HTMLElement>('[data-i]')!.dataset.i === String(i)) {
            if (v.paused) playVideo(v);
          } else v.pause();
        });
      }
      const y = scrollOf(i);
      const lenis = getLenis();
      if (lenis) lenis.scrollTo(y, { duration: SWIPE_SECONDS, lock: true, force: true, easing: (p) => 1 - (1 - p) ** 3 });
      else window.scrollTo({ top: y, behavior: 'smooth' });
    };

    const onStart = (e: TouchEvent) => {
      // Not while the popup is open over the reel.
      start = e.touches.length === 1 && !(e.target as Element).closest('dialog') ? e.touches[0] : null;
      mine = null;
      dy = 0;
    };
    const onMove = (e: TouchEvent) => {
      const st = trigger.current;
      if (!start || !st || e.touches.length !== 1) return;
      dy = start.clientY - e.touches[0].clientY;
      if (mine === null) {
        const dx = start.clientX - e.touches[0].clientX;
        if (!dx && !dy) return;
        const at = ((window.scrollY - st.start) / (st.end - st.start)) * last;
        // Just below the reel, a swipe back goes to the last video rather than flying up through them.
        from = at > last + 0.02 ? last + 1 : Math.round(at);
        const inReach = dy > 0 ? at < last - 0.02 : at > 0.02 && window.scrollY - st.end < window.innerHeight;
        mine = performance.now() < busyUntil || (Math.abs(dy) >= Math.abs(dx) && inReach);
      }
      if (!mine) return;
      e.preventDefault();
      e.stopPropagation(); // Lenis would cancel the move under way.
    };
    const onEnd = () => {
      if (start && mine && Math.abs(dy) >= SWIPE_MIN && performance.now() >= busyUntil) {
        go(Math.min(last, Math.max(0, from + Math.sign(dy))));
      }
      start = null;
    };
    const onCancel = () => (start = null);

    window.addEventListener('touchstart', onStart, { capture: true, passive: true });
    window.addEventListener('touchmove', onMove, { capture: true, passive: false });
    window.addEventListener('touchend', onEnd, { capture: true, passive: true });
    window.addEventListener('touchcancel', onCancel, { capture: true, passive: true });
    return () => {
      window.removeEventListener('touchstart', onStart, { capture: true });
      window.removeEventListener('touchmove', onMove, { capture: true });
      window.removeEventListener('touchend', onEnd, { capture: true });
      window.removeEventListener('touchcancel', onCancel, { capture: true });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, videos]);

  // Mouse wheel and touchpad (client: one scroll brings the next video to the middle, not a free scroll that stops
  // between two). Inside the reel the wheel no longer moves the page: one gesture moves exactly one video, and the
  // page glides there. Past the last video the page scrolls as usual.
  // What a gesture is:
  // - a mouse notch (wheelDelta a multiple of 120, or line mode): one of its own, once NOTCH_MIN_MS have passed since
  //   the last move (so scrolling on moves on, a video per notch, without waiting);
  // - a touchpad swipe: its whole run of events, momentum included, ends at a pause of WHEEL_GAP_MS. A Windows
  //   touchpad sends big deltas (100+ px) many times a second: counted as notches, one swipe flew through several
  //   videos. A new swipe while the last one's momentum still runs is told by its rise (`rising`): momentum only
  //   ever decays.
  useEffect(() => {
    if (reduced || videos.length < 2) return;
    const last = videos.length - 1;
    let busyUntil = 0;
    let lastWheel = 0;
    /** Travel so far in this gesture, and whether it has moved a video already. */
    let acc = 0;
    let fired = false;
    /** The latest sizes of the touchpad's deltas in this gesture, newest last. */
    const recent: number[] = [];
    const rising = () => {
      if (recent.length < 2 * IMPULSE_SPAN) return false;
      const avg = (from: number) => recent.slice(from, from + IMPULSE_SPAN).reduce((s, v) => s + v, 0) / IMPULSE_SPAN;
      const newer = avg(recent.length - IMPULSE_SPAN);
      return newer >= IMPULSE_MIN_PX && newer > avg(recent.length - 2 * IMPULSE_SPAN) * IMPULSE_RISE;
    };
    /** The video the page is gliding to, and when that move began. */
    let target = 0;
    let movedAt = -1e9;

    const go = (i: number) => {
      target = i;
      movedAt = performance.now();
      busyUntil = movedAt + WHEEL_SECONDS * 1000;
      const y = scrollOf(i);
      const lenis = getLenis();
      if (lenis) lenis.scrollTo(y, { duration: WHEEL_SECONDS, lock: true, force: true, easing: (p) => 1 - (1 - p) ** 3 });
      else window.scrollTo({ top: y, behavior: 'smooth' });
    };

    const onWheel = (e: WheelEvent) => {
      const st = trigger.current;
      // Not for pinch-zoom, sideways scrolls, or while the popup is open over the reel.
      if (!st || e.ctrlKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX) || document.querySelector('dialog[open]')) return;
      const now = performance.now();
      const legacy = (e as WheelEvent & { wheelDeltaY?: number }).wheelDeltaY ?? 0;
      // A touchpad streams an event every 8–16 ms; a notch apart from the one before is a mouse.
      const notch = (e.deltaMode === 1 || (legacy !== 0 && legacy % 120 === 0)) && now - lastWheel >= NOTCH_APART_MS;
      const fresh =
        now - lastWheel > WHEEL_GAP_MS ||
        (notch ? now - movedAt >= NOTCH_MIN_MS : fired && now - movedAt >= IMPULSE_AFTER_MS && rising());
      if (fresh) {
        acc = 0;
        fired = false;
        recent.length = 0;
      }
      lastWheel = now;
      if (!notch) {
        recent.push(Math.abs(e.deltaY));
        if (recent.length > 2 * IMPULSE_SPAN) recent.shift();
      }
      const dy = e.deltaY;
      const at = ((window.scrollY - st.start) / (st.end - st.start)) * last;
      const inReach = dy > 0 ? at > -0.02 && at < last - 0.02 : at > 0.02 && window.scrollY - st.end < window.innerHeight;
      if (!(now < busyUntil || fired || inReach)) return;
      e.preventDefault();
      e.stopPropagation(); // Lenis would scroll the page too.
      acc += dy;
      if (fired || Math.abs(acc) < WHEEL_MIN) return;
      fired = true;
      // A new gesture while the page still glides goes one further from where it is heading. Just below the reel,
      // scrolling back goes to the last video rather than flying up through them.
      const from = now < busyUntil ? target : at > last + 0.02 ? last + 1 : Math.round(at);
      go(Math.min(last, Math.max(0, from + Math.sign(acc))));
    };

    window.addEventListener('wheel', onWheel, { capture: true, passive: false });
    return () => window.removeEventListener('wheel', onWheel, { capture: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, videos]);

  if (reduced) {
    return (
      <div className="px-[clamp(1rem,5vw,5rem)] pt-28 pb-44">
        {heading}
        <ol className="mx-auto mt-10 flex max-w-3xl flex-col items-center gap-10">
          {videos.map((v, i) => (
            <li key={i} className="flex w-full flex-col items-center gap-3">
              <Screen video={v} index={i} active onOpen={show} />
              <p>{v.title[locale]}</p>
              {links(v)}
            </li>
          ))}
        </ol>
        {popup}
      </div>
    );
  }

  return (
    <div ref={root} className="relative" style={{ height: `${100 + (videos.length - 1) * STEP_VH}svh` }}>
      {/* Phones: the video takes the screen under the header, with only its two links under it (globals.css). */}
      <div className="reel-stage sticky top-0 flex h-svh flex-col overflow-hidden pt-[var(--header-h)] md:pb-4">
        <div className="max-md:sr-only">{heading}</div>
        {/* Not a touch target: sharing the front screen's 3D plane, it swallowed taps on the video's buttons. */}
        <div className="pointer-events-none relative min-h-0 flex-1 [perspective:1200px] [transform-style:preserve-3d]">
          {videos.map((v, i) => (
            <div key={i} data-i={i} className="reel-slot">
              <Screen video={v} index={i} active={i === active} still={Math.abs(i - active) <= 1} onOpen={show} inline={phone} />
            </div>
          ))}
        </div>
        <div className="reel-info relative z-[200] mt-3 flex flex-col items-center gap-2 text-center">
          <p key={active} className="rise-in display-wide text-base font-semibold uppercase max-md:sr-only">
            {videos[active].title[locale]}
          </p>
          {links(videos[active])}
          <p dir="ltr" className="font-mono text-[11px] tracking-[0.3em] text-muted max-md:hidden">
            <span className="text-amber">{pad(active + 1)}</span> / {pad(videos.length)}
          </p>
          {active < videos.length - 1 && <ScrollCue label={t.scrollForMore} className="mt-2 max-md:hidden" />}
        </div>
      </div>
      {popup}
    </div>
  );
}
