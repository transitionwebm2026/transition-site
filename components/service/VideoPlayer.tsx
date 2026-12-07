'use client';

import { useEffect, useRef, useState } from 'react';
import { asset } from '@/lib/img';
import { useLocale } from '@/lib/useLocale';
import type { Video } from '@/lib/work';

/**
 * One portrait video, filling its frame. It plays (muted) while `active`; `near` ones are loaded ahead. Only `still`
 * ones (by default the near ones) show their still: screens further away are hidden, and theirs can wait.
 * `onEnded` (instead of looping) lets a carousel move on to the next.
 */
export default function VideoPlayer({
  video,
  index,
  active,
  near = active,
  still = near,
  onEnded,
}: {
  video: Video;
  index: number;
  active: boolean;
  near?: boolean;
  still?: boolean;
  onEnded?: () => void;
}) {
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

  if (!video.src) {
    // PLACEHOLDER screen until the video file is added in lib/work.ts.
    return (
      <div className="reel-empty" style={{ '--hue': `${(index * 47 + 20) % 360}` } as React.CSSProperties}>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[min(3rem,40%)]">
          <path d="M8 5.5v13l11-6.5z" fill="currentColor" />
        </svg>
        <p className="mt-3 px-2 text-center font-mono text-[11px] tracking-[0.2em] uppercase">{t.videoSoon}</p>
      </div>
    );
  }

  return (
    <>
      <video
        ref={player}
        src={near ? video.src : undefined}
        poster={still ? asset(video.poster) : undefined}
        muted={muted}
        loop={!onEnded}
        onEnded={onEnded}
        playsInline
        preload="metadata"
        aria-label={video.title[locale]}
        className="size-full object-cover"
      />
      <button type="button" onClick={() => setMuted((m) => !m)} tabIndex={active ? 0 : -1} className="reel-mute">
        {muted ? t.unmute : t.mute}
      </button>
    </>
  );
}
