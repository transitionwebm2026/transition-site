'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useStore } from '@/lib/store';
import { useLocale } from '@/lib/useLocale';

/** `d` brought into (-count/2, count/2]: how far item i is from the front, the short way round. */
const offset = (i: number, at: number, count: number) => {
  const d = (((i - at) % count) + count) % count;
  return d > count / 2 ? d - count : d;
};

const Icon = ({ path }: { path: string }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={path} />
  </svg>
);

/**
 * A turning carousel: the front item large, its neighbours standing back on both sides. It moves on by itself
 * (not while hovered, focused, off screen, paused, or with reduced motion), and by arrows, swipe or a click on a
 * neighbour. Items that report their own end (videos) call `next` instead of being timed.
 */
export default function Carousel({
  title,
  count,
  ratio,
  interval = 3500,
  selfTimed,
  children,
}: {
  title: string;
  count: number;
  /** Width / height of an item. */
  ratio: number;
  interval?: number;
  selfTimed?: (i: number) => boolean;
  children: (i: number, state: { active: boolean; near: boolean; playing: boolean; next: () => void }) => ReactNode;
}) {
  const { t } = useLocale();
  const reduced = useStore((s) => s.reducedMotion);
  const started = useStore((s) => s.started);
  const [at, setAt] = useState(0);
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const [seen, setSeen] = useState(false);
  const root = useRef<HTMLElement>(null);
  const press = useRef<number | null>(null);
  const turn = (step: number) => setAt((i) => (i + step + count) % count);
  const auto = !paused && !reduced && started && seen && count > 1;

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting), { threshold: 0.35 });
    observer.observe(root.current!);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!auto || held || selfTimed?.(at)) return;
    const timer = window.setTimeout(() => turn(1), interval);
    return () => window.clearTimeout(timer);
  });

  return (
    <section
      ref={root}
      aria-label={title}
      aria-roledescription="carousel"
      className="carousel"
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
    >
      <h2 className="carousel__title">{title}</h2>
      <div
        dir="ltr"
        className="carousel__stage"
        style={{ '--ratio': ratio } as React.CSSProperties}
        onPointerDown={(e) => (press.current = e.clientX)}
        onPointerUp={(e) => {
          const dx = press.current === null ? 0 : e.clientX - press.current;
          press.current = null;
          if (Math.abs(dx) > 40) turn(dx < 0 ? 1 : -1);
        }}
        onPointerCancel={() => (press.current = null)}
      >
        {Array.from({ length: count }, (_, i) => {
          const d = offset(i, at, count);
          const active = d === 0;
          return (
            <div
              key={i}
              className={`carousel__item ${active ? 'is-active' : ''} ${Math.abs(d) > 1 ? 'is-hidden' : ''}`}
              style={{ '--d': d, '--a': Math.abs(d) } as React.CSSProperties}
              inert={!active && Math.abs(d) > 1}
              onClick={active ? undefined : () => setAt(i)}
            >
              {children(i, { active: active && seen, near: Math.abs(d) <= 1 && seen, playing: auto, next: () => turn(1) })}
            </div>
          );
        })}
      </div>
      <div dir="ltr" className="carousel__controls">
        <button type="button" onClick={() => turn(-1)} aria-label={t.previous}>
          <Icon path="m14.5 6-6 6 6 6" />
        </button>
        <span aria-live={auto ? 'off' : 'polite'}>
          {at + 1} / {count}
        </span>
        <button type="button" onClick={() => turn(1)} aria-label={t.next}>
          <Icon path="m9.5 6 6 6-6 6" />
        </button>
        {!reduced && (
          <button type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? t.play : t.pause}>
            <Icon path={paused ? 'M8 5.5v13l11-6.5z' : 'M9 6v12M15 6v12'} />
          </button>
        )}
      </div>
    </section>
  );
}
