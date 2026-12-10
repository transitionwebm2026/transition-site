'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { asset, responsive } from '@/lib/img';
import { getLenis } from '@/lib/scroll';
import { useStore } from '@/lib/store';
import { useLocale } from '@/lib/useLocale';
import type { Video } from '@/lib/work';
import { trackAudible } from '@/lib/videoSound';
import Img from '../ui/Img';

export type LightboxItem = { kind: 'image'; src: string; alt: string } | { kind: 'video'; video: Video };

export type LightboxOpen = {
  /** Which item, and the one it was opened from (it flies back there on close). */
  index: number;
  /** Where the item sat on the page, to grow out of it. */
  from: DOMRect | null;
  /** A video picks up where the small one was. */
  startAt?: number;
  /** The picture the page already showed (its URL), held under the large one until that arrives. */
  still?: string;
};

const Icon = ({ path, className = 'size-5' }: { path: string; className?: string }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d={path} />
  </svg>
);

/**
 * One design or video, large, over a blurred page. It grows out of the item that was clicked and flies back into it
 * on close; arrows, the keyboard (← → Esc) and a swipe move through the rest. Videos play with sound and controls.
 */
export default function MediaLightbox({
  label,
  items,
  ratio,
  open,
  caption,
  onClose,
}: {
  /** What the items are, e.g. "Designs". */
  label: string;
  items: readonly LightboxItem[];
  /** Width / height of the items. */
  ratio: number;
  open: LightboxOpen;
  caption: (i: number) => string;
  /** Called with the item shown last, once the closing animation is done. */
  onClose: (index: number) => void;
}) {
  const { t } = useLocale();
  const dialog = useRef<HTMLDialogElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const media = useRef<HTMLDivElement>(null);
  const chrome = useRef<HTMLDivElement>(null);
  const press = useRef<number | null>(null);
  const closing = useRef(false);
  const [at, setAt] = useState(open.index);
  const step = useRef(0);
  const count = items.length;
  const reduced = () => useStore.getState().reducedMotion;
  /** How wide an image shows: .lightbox__frame's width in globals.css. */
  const sizes = `(min-width: 768px) calc((100vh - 8rem) * ${ratio}), calc(100vw - 2rem)`;

  /** The transform that puts the frame over `rect` (same ratio, so one scale). */
  const over = (rect: DOMRect) => {
    const to = frame.current!.getBoundingClientRect();
    return {
      x: rect.left + rect.width / 2 - (to.left + to.width / 2),
      y: rect.top + rect.height / 2 - (to.top + to.height / 2),
      scale: rect.width / to.width,
    };
  };

  useLayoutEffect(() => {
    const el = dialog.current!;
    if (!el.open) el.showModal();
    getLenis()?.stop();
    if (reduced()) {
      gsap.fromTo([shade.current, frame.current, chrome.current], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.25 });
    } else {
      const tl = gsap.timeline();
      tl.fromTo(shade.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.45, ease: 'power2.out' }, 0);
      tl.fromTo(
        frame.current,
        open.from ? { ...over(open.from), autoAlpha: 1 } : { scale: 0.9, y: 30, autoAlpha: 0 },
        { x: 0, y: 0, scale: 1, autoAlpha: 1, duration: 0.8, ease: 'expo.out', clearProps: 'transform' },
        0,
      );
      tl.fromTo(chrome.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, 0.25);
    }
    return () => void getLenis()?.start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    const done = () => {
      dialog.current?.close();
      onClose(at);
    };
    media.current?.querySelector('video')?.pause();
    if (reduced()) {
      gsap.to([shade.current, frame.current, chrome.current], { autoAlpha: 0, duration: 0.2, onComplete: done });
      return;
    }
    const back = at === open.index && open.from;
    const tl = gsap.timeline({ onComplete: done });
    tl.to(chrome.current, { autoAlpha: 0, duration: 0.2 }, 0);
    tl.to(frame.current, back ? { ...over(open.from!), duration: 0.6, ease: 'expo.inOut' } : { scale: 0.92, autoAlpha: 0, duration: 0.35, ease: 'power2.in' }, 0);
    tl.to(shade.current, { autoAlpha: 0, duration: 0.45, ease: 'power2.in' }, back ? 0.15 : 0);
  }, [at, onClose, open.from, open.index]);

  const go = useCallback(
    (dir: number) => {
      if (count < 2 || closing.current) return;
      step.current = dir;
      setAt((i) => (i + dir + count) % count);
    },
    [count],
  );

  // A new item slides in from the side it came from.
  useLayoutEffect(() => {
    if (!step.current || reduced()) return;
    gsap.fromTo(media.current, { autoAlpha: 0, x: step.current * 60 }, { autoAlpha: 1, x: 0, duration: 0.55, ease: 'expo.out' });
  }, [at]);

  // The pictures either side start loading, so the arrows show them at once.
  useEffect(() => {
    if (count < 2) return;
    for (const d of [1, -1]) {
      const next = items[(at + d + count) % count];
      if (next.kind !== 'image') continue;
      const r = responsive(next.src);
      const img = new Image();
      if (r.srcSet) {
        img.sizes = sizes;
        img.srcset = r.srcSet;
      }
      img.src = r.src;
    }
  }, [at, count, items, sizes]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);

  const item = items[at];

  return (
    <dialog
      ref={dialog}
      aria-label={`${label}: ${caption(at)}`}
      data-lenis-prevent
      className="lightbox"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        // A click on the empty space around the item closes it.
        if (e.target === e.currentTarget || (e.target as HTMLElement).dataset.backdrop !== undefined) close();
      }}
    >
      <div ref={shade} className="lightbox__shade" data-backdrop />

      <div className="lightbox__stage" data-backdrop>
        <div
          ref={frame}
          className="lightbox__frame"
          style={{ '--ratio': ratio } as React.CSSProperties}
          // Swiping only over images: on a video it would fight its own seek bar.
          onPointerDown={(e) => (press.current = item.kind === 'image' ? e.clientX : null)}
          onPointerUp={(e) => {
            const dx = press.current === null ? 0 : e.clientX - press.current;
            press.current = null;
            if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
          }}
          onPointerCancel={() => (press.current = null)}
        >
          <div
            ref={media}
            className="size-full bg-contain bg-center bg-no-repeat"
            style={item.kind === 'image' && at === open.index && open.still ? { backgroundImage: `url("${open.still}")` } : undefined}
          >
            {item.kind === 'image' ? (
              // No colour fill while it loads: the still underneath shows through instead.
              <Img
                key={item.src}
                src={item.src}
                sizes={sizes}
                alt={item.alt}
                draggable={false}
                className="size-full object-contain"
                style={{ backgroundColor: 'transparent' }}
              />
            ) : (
              <video
                key={item.video.id}
                src={asset(item.video.src)}
                poster={asset(item.video.poster)}
                controls
                playsInline
                ref={(v) => () => void (v && trackAudible(v, true))}
                onPlay={(e) => trackAudible(e.currentTarget)}
                onPause={(e) => trackAudible(e.currentTarget)}
                onVolumeChange={(e) => trackAudible(e.currentTarget)}
                className="size-full bg-black object-contain"
                onLoadedMetadata={(e) => {
                  const v = e.currentTarget;
                  if (at === open.index && open.startAt) v.currentTime = open.startAt;
                  // Sound on, since the visitor asked for this video; browsers that refuse it get it muted.
                  void v.play().catch(() => {
                    v.muted = true;
                    void v.play().catch(() => {});
                  });
                }}
              />
            )}
          </div>
        </div>
      </div>

      <div ref={chrome} className="lightbox__chrome">
        <div className="lightbox__bar">
          <div className="min-w-0">
            <p className="lightbox__label">{label}</p>
            <p className="lightbox__caption display-wide">{caption(at)}</p>
          </div>
          <button type="button" onClick={close} className="lightbox__btn" aria-label={t.close} autoFocus>
            <Icon path="M6 6l12 12M18 6 6 18" />
          </button>
        </div>
        {count > 1 && (
          <div dir="ltr" className="lightbox__arrows">
            <button type="button" onClick={() => go(-1)} className="lightbox__btn" aria-label={t.previous}>
              <Icon path="m14.5 6-6 6 6 6" />
            </button>
            <button type="button" onClick={() => go(1)} className="lightbox__btn" aria-label={t.next}>
              <Icon path="m9.5 6 6 6-6 6" />
            </button>
          </div>
        )}
      </div>
    </dialog>
  );
}
