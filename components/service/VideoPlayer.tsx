'use client';

import { useEffect, useRef, useState } from 'react';
import { asset } from '@/lib/img';
import { useLocale } from '@/lib/useLocale';
import { playVideo, toggleSound, trackAudible } from '@/lib/videoSound';
import type { Video } from '@/lib/work';

const Icon = ({ children }: { children: React.ReactNode }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[1.15rem]">
    {children}
  </svg>
);

/**
 * One portrait video, filling its frame, with its own pause and sound buttons. It plays (with sound, see
 * lib/videoSound.ts) while `active` and on screen; `near` ones are loaded ahead (their start), `buffer` ones whole. Only `still` ones (by default the near
 * ones) show their still: screens further away are hidden, and theirs can wait. `onEnded` (instead of looping) lets a
 * carousel move on to the next.
 */
export default function VideoPlayer({
  video,
  index,
  active,
  near = active,
  still = near,
  buffer = active,
  onEnded,
}: {
  video: Video;
  index: number;
  active: boolean;
  near?: boolean;
  still?: boolean;
  /** Download the whole video ahead (the next one, so it starts at once); the others of `near` fetch only their start. */
  buffer?: boolean;
  onEnded?: () => void;
}) {
  const { locale, t } = useLocale();
  const player = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(false);
  const [paused, setPaused] = useState(true);

  useEffect(() => {
    const v = player.current;
    if (!v) return;
    if (!active) {
      v.pause();
      return;
    }
    // Already started by the swipe that brought it (the reel starts it within the gesture, so phones allow sound).
    if (v.paused) playVideo(v);
    // Scrolled out of sight it stops (its sound would follow the visitor down the page), and picks up on the way back.
    let hidden = false;
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio < 0.25) {
          if (!v.paused) {
            hidden = true;
            v.pause();
          }
        } else if (hidden) {
          hidden = false;
          playVideo(v);
        }
      },
      { threshold: [0, 0.25] },
    );
    seen.observe(v);
    return () => seen.disconnect();
  }, [active, near]);

  useEffect(() => {
    const v = player.current;
    return () => {
      if (v) trackAudible(v, true);
    };
  }, []);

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

  const togglePlay = () => {
    const v = player.current!;
    if (!v.paused) return v.pause();
    playVideo(v);
  };

  return (
    <>
      <video
        ref={player}
        src={near ? asset(video.src) : undefined}
        poster={still ? asset(video.poster) : undefined}
        loop={!onEnded}
        onEnded={onEnded}
        onPlay={(e) => {
          setPaused(false);
          trackAudible(e.currentTarget);
        }}
        onPause={(e) => {
          setPaused(true);
          trackAudible(e.currentTarget);
        }}
        onVolumeChange={(e) => {
          setMuted(e.currentTarget.muted);
          trackAudible(e.currentTarget);
        }}
        playsInline
        preload={buffer ? 'auto' : 'metadata'}
        aria-label={video.title[locale]}
        className="size-full object-cover"
      />
      {active && (
        <div dir="ltr" data-video-controls className="video-controls">
          <button type="button" onClick={togglePlay} className="video-btn" aria-label={paused ? t.play : t.pause}>
            <Icon>{paused ? <path d="M8 5.5v13l11-6.5z" fill="currentColor" /> : <path d="M7 5h3.4v14H7zM13.6 5H17v14h-3.4z" fill="currentColor" />}</Icon>
          </button>
          <button type="button" onClick={() => toggleSound(player.current!)} className="video-btn" aria-label={muted ? t.unmute : t.mute}>
            <Icon>
              <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" />
              <path
                d={muted ? 'm15.5 9.5 5 5m0-5-5 5' : 'M15.5 9a4.2 4.2 0 0 1 0 6M18 6.8a7.5 7.5 0 0 1 0 10.4'}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </Icon>
          </button>
        </div>
      )}
    </>
  );
}
