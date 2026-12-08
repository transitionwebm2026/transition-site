'use client';

import { useState } from 'react';
import { flushSync } from 'react-dom';
import { asset } from '@/lib/img';
import { useLocale } from '@/lib/useLocale';
import type { Video } from '@/lib/work';
import MediaLightbox, { type LightboxOpen } from './MediaLightbox';

/**
 * A media production video before it is played: its still, filling the frame, with the play button in the middle.
 * Tapping it opens the video large (useVideoPopup).
 */
export default function VideoPoster({
  video,
  index,
  active,
  still = active,
  onOpen,
}: {
  video: Video;
  index: number;
  /** The one in front: shows the button and takes focus. */
  active: boolean;
  /** Load the picture (screens further away can wait). */
  still?: boolean;
  onOpen: (video: Video, el: HTMLElement) => void;
}) {
  const { locale, t } = useLocale();

  if (!video.src) {
    // PLACEHOLDER screen until the video file is added in lib/work.ts.
    return (
      <div className="reel-empty" style={{ '--hue': `${(index * 47 + 20) % 360}` } as React.CSSProperties}>
        <p className="px-2 text-center font-mono text-[11px] tracking-[0.2em] uppercase">{t.videoSoon}</p>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={(e) => onOpen(video, e.currentTarget)}
      tabIndex={active ? 0 : -1}
      aria-label={`${t.play}: ${video.title[locale]}`}
      className="video-poster"
    >
      {still && video.poster && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={asset(video.poster)} alt="" draggable={false} className="size-full object-cover" />
      )}
      {active && (
        <span className="video-poster__play">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-8">
            <path d="M8 5.5v13l11-6.5z" fill="currentColor" />
          </svg>
        </span>
      )}
    </button>
  );
}

/** The popup the posters open, with sound and the player's own controls; its arrows move through the rest. */
export function useVideoPopup(videos: readonly Video[], onClosed?: (index: number) => void) {
  const { locale, t } = useLocale();
  const [open, setOpen] = useState<LightboxOpen | null>(null);
  const playable = videos.filter((v) => v.src);

  const show = (video: Video, el: HTMLElement) => {
    // On the page and started within the tap itself: phones allow sound only that way.
    flushSync(() => setOpen({ index: playable.indexOf(video), from: el.getBoundingClientRect() }));
    void document
      .querySelector<HTMLVideoElement>('dialog.lightbox video')
      ?.play()
      .catch(() => {});
  };

  const popup = open && (
    <MediaLightbox
      label={t.videos}
      items={playable.map((video) => ({ kind: 'video' as const, video }))}
      ratio={9 / 16}
      open={open}
      caption={(i) => playable[i].title[locale]}
      onClose={(i) => {
        setOpen(null);
        onClosed?.(videos.indexOf(playable[i]));
      }}
    />
  );

  return { show, popup };
}
