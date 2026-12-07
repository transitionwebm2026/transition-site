'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useStore } from '@/lib/store';
import { useLocale } from '@/lib/useLocale';

/** `d` brought into (-count/2, count/2]: how far item i is from the front, the short way round. */
const offset = (i: number, at: number, count: number) => {
  const d = (((i - at) % count) + count) % count;
  return d > count / 2 ? d - count : d;
};

const Icon = ({ path, className = 'size-3.5' }: { path: string; className?: string }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={path} />
  </svg>
);

/**
 * A carousel: the front item large in the middle, its neighbours smaller and dimmed on both sides, an arrow at each
 * side. It moves on by itself
 * (not while hovered, focused, off screen, paused, or with reduced motion), and by arrows, swipe or a click on a
 * neighbour. Items that report their own end (videos) call `next` instead of being timed.
 */
export default function Carousel({
  title,
  count,
  ratio,
  interval = 3500,
  selfTimed,
  onOpen,
  hold = false,
  show,
  children,
}: {
  title: string;
  count: number;
  /** Width / height of an item. */
  ratio: number;
  interval?: number;
  selfTimed?: (i: number) => boolean;
  /** Clicking the front item (or its expand button) opens it large; `el` is where it sits. */
  onOpen?: (i: number, el: HTMLElement) => void;
  /** Stops it moving on, e.g. while one of its items is open large. */
  hold?: boolean;
  /** Brings this item to the front (a new object each time), e.g. the one last seen large. */
  show?: { index: number };
  /**
   * `near`: the front item or one beside it, while the carousel is on screen. `around`: the same, on screen or not
   * (what is worth showing a still of before it is scrolled to).
   */
  children: (i: number, state: { active: boolean; near: boolean; around: boolean; playing: boolean; next: () => void }) => ReactNode;
}) {
  const { t } = useLocale();
  const reduced = useStore((s) => s.reducedMotion);
  const started = useStore((s) => s.started);
  const [at, setAt] = useState(0);
  const [held, setHeld] = useState(false);
  const [seen, setSeen] = useState(false);
  const root = useRef<HTMLElement>(null);
  const press = useRef<number | null>(null);
  /** The last press was a swipe, not a click. */
  const swiped = useRef(false);
  const turn = (step: number) => setAt((i) => (i + step + count) % count);
  const auto = !reduced && started && seen && count > 1;

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting), { threshold: 0.35 });
    observer.observe(root.current!);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (show) setAt(show.index);
  }, [show]);

  useEffect(() => {
    if (!auto || held || hold || selfTimed?.(at)) return;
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
      {/* Left to right in both languages: the previous item is on the left, the next on the right, like the arrows. */}
      <div dir="ltr" className="carousel__body">
        <div
          className="carousel__stage"
          style={{ '--ratio': ratio } as React.CSSProperties}
          onPointerDown={(e) => {
            press.current = e.clientX;
            swiped.current = false;
          }}
          onPointerUp={(e) => {
            const dx = press.current === null ? 0 : e.clientX - press.current;
            press.current = null;
            swiped.current = Math.abs(dx) > 8;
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
                className={`carousel__item ${active ? 'is-active' : ''} ${active && onOpen ? 'can-open' : ''} ${Math.abs(d) > 1 ? 'is-hidden' : ''}`}
                style={{ '--d': d, '--a': Math.abs(d) } as React.CSSProperties}
                inert={!active && Math.abs(d) > 1}
                onClick={(e) => {
                  if (swiped.current) return;
                  if (!active) setAt(i);
                  // The item's own buttons (a video's sound) keep their click.
                  else if (onOpen && !(e.target as HTMLElement).closest('button')) onOpen(i, e.currentTarget);
                }}
              >
                {children(i, {
                  active: active && seen,
                  near: Math.abs(d) <= 1 && seen,
                  around: Math.abs(d) <= 1,
                  playing: auto && !hold,
                  next: () => turn(1),
                })}
                {active && onOpen && (
                  <button
                    type="button"
                    className="carousel__open"
                    aria-label={`${t.enlarge}: ${title} ${i + 1}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpen(i, e.currentTarget.parentElement!);
                    }}
                  >
                    <Icon path="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
        {count > 1 && (
          <>
            <button type="button" className="carousel__arrow carousel__arrow--prev" onClick={() => turn(-1)} aria-label={t.previous}>
              <Icon path="m14.5 6-6 6 6 6" className="size-[1.15rem]" />
            </button>
            <button type="button" className="carousel__arrow carousel__arrow--next" onClick={() => turn(1)} aria-label={t.next}>
              <Icon path="m9.5 6 6 6-6 6" className="size-[1.15rem]" />
            </button>
          </>
        )}
      </div>
    </section>
  );
}
