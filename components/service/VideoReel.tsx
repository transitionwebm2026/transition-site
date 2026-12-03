'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { useStore } from '@/lib/store';
import { useLocale } from '@/lib/useLocale';
import type { Video } from '@/lib/work';

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** Scroll distance per video, in viewport heights. */
const STEP_VH = 85;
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

function Screen({ video, index, active, near }: { video: Video; index: number; active: boolean; near: boolean }) {
  const { locale, t } = useLocale();
  const player = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);

  useEffect(() => {
    const v = player.current;
    if (!v) return;
    if (active) void v.play().catch(() => {});
    else {
      v.pause();
      setMuted(true);
    }
  }, [active, near]);

  return (
    <div className={`reel-screen reel-screen--${video.shape} ${active ? 'is-active' : ''}`}>
      {video.src ? (
        <>
          <video
            ref={player}
            src={near ? video.src : undefined}
            poster={video.poster}
            muted={muted}
            loop
            playsInline
            preload="metadata"
            aria-label={video.title[locale]}
            className="size-full object-cover"
          />
          <button type="button" onClick={() => setMuted((m) => !m)} tabIndex={active ? 0 : -1} className="reel-mute">
            {muted ? t.unmute : t.mute}
          </button>
        </>
      ) : (
        // PLACEHOLDER screen until the video file is added in lib/work.ts.
        <div className="reel-empty" style={{ '--hue': `${(index * 47 + 20) % 360}` } as React.CSSProperties}>
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-12">
            <path d="M8 5.5v13l11-6.5z" fill="currentColor" />
          </svg>
          <p className="mt-3 font-mono text-[11px] tracking-[0.2em] uppercase">{t.videoSoon}</p>
        </div>
      )}
    </div>
  );
}

/**
 * The video library: the page scroll flies through the videos one by one, each arriving out of depth to the front
 * of the frame, where it plays. Reduced motion: a plain list.
 */
export default function VideoReel({ videos, heading }: { videos: readonly Video[]; heading: ReactNode }) {
  const { locale, t } = useLocale();
  const reduced = useStore((s) => s.reducedMotion);
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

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
      render(st.progress);
    },
    { scope: root, dependencies: [reduced, videos] },
  );

  if (reduced) {
    return (
      <div className="px-[clamp(1rem,5vw,5rem)] pt-28 pb-44">
        {heading}
        <ol className="mx-auto mt-10 flex max-w-3xl flex-col items-center gap-10">
          {videos.map((v, i) => (
            <li key={i} className="flex w-full flex-col items-center gap-3">
              <Screen video={v} index={i} active near />
              <p>{v.title[locale]}</p>
            </li>
          ))}
        </ol>
      </div>
    );
  }

  return (
    <div ref={root} className="relative" style={{ height: `${100 + (videos.length - 1) * STEP_VH}svh` }}>
      <div className="sticky top-0 flex h-svh flex-col overflow-hidden pt-[4.5rem] pb-[7.5rem] md:pb-20">
        {heading}
        <div className="relative min-h-0 flex-1 [perspective:1200px] [transform-style:preserve-3d]">
          {videos.map((v, i) => (
            <div key={i} data-i={i} className="reel-slot">
              <Screen video={v} index={i} active={i === active} near={Math.abs(i - active) <= 1} />
            </div>
          ))}
        </div>
        <div className="relative z-[200] mt-3 flex flex-col items-center gap-2 text-center max-md:pl-24">
          <p key={active} className="rise-in display-wide text-base font-semibold uppercase">
            {videos[active].title[locale]}
          </p>
          <p dir="ltr" className="font-mono text-[11px] tracking-[0.3em] text-muted">
            <span className="text-amber">{pad(active + 1)}</span> / {pad(videos.length)}
          </p>
          {active < videos.length - 1 && <p className="text-xs text-ink/60">{t.scrollForMore}</p>}
        </div>
      </div>
    </div>
  );
}
