'use client';

import { useState } from 'react';
import { sectionPath } from '@/lib/routes';
import { useLocale } from '@/lib/useLocale';
import { PROFILES, type Category } from '@/lib/work';
import Img from '../ui/Img';
import CallToAction from './CallToAction';
import Carousel from './Carousel';
import MediaLightbox, { type LightboxOpen } from './MediaLightbox';
import PlatformIcons from './PlatformIcons';
import Portrait from './Portrait';
import ServiceShell from './ServiceShell';
import VideoPlayer from './VideoPlayer';

/** Tiles shown while a profile has no designs yet. PLACEHOLDER. */
const EMPTY_DESIGNS = 5;

/** How wide the pictures show (globals.css: .profile__photo, and .carousel__item in the wider column). */
const PHOTO_SIZES = '(min-width: 1200px) 480px, (min-width: 768px) 40vw, 100vw';
const DESIGN_SIZES = '(min-width: 1440px) 400px, (min-width: 768px) 28vw, calc((100vw - 3.4rem) * 0.64)';

/**
 * One doctor / client. The first screen is two columns of equal height: the photo with a few words under it, and
 * beside it their designs above their videos, both turning.
 */
export default function ProfileView({ index, category, id }: { index: number; category: Category; id: string }) {
  const { locale, t, services } = useLocale();
  const profile = PROFILES[category].find((p) => p.id === id)!;
  const designs = profile.designs.length || EMPTY_DESIGNS;
  const name = profile.name[locale];
  const designRatio = profile.designRatio ?? 4 / 5;
  /** The design or video shown large, if any. */
  const [open, setOpen] = useState<(LightboxOpen & { list: 'designs' | 'videos' }) | null>(null);
  /** After a visit to the large view, each carousel shows the item seen last. */
  const [shown, setShown] = useState<{ list: 'designs' | 'videos'; index: number } | null>(null);
  const closed = (index: number) => {
    if (open && index !== open.index) setShown({ list: open.list, index });
    setOpen(null);
  };
  /** A client with only designs, or only videos, shows just that panel, not an empty one. */
  const showVideos = profile.videos.length > 0;
  const showDesigns = profile.designs.length > 0 || !showVideos;
  const designItems = profile.designs.map((src, i) => ({ kind: 'image' as const, src, alt: `${t.design} ${i + 1} — ${name}` }));
  const videoItems = profile.videos.filter((v) => v.src).map((video) => ({ kind: 'video' as const, video }));

  return (
    <ServiceShell index={index} back={{ href: sectionPath(locale, services[index].slug, category), label: t.profiles }}>
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 bg-void/80" />
      <main className="relative">
        <div className="profile">
          <div className="profile__grid">
            <article className="profile__card">
              <div className="profile__photo">
                <Portrait src={profile.photo} alt={name} sizes={PHOTO_SIZES} priority />
              </div>
              <div className="profile__words">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h1 className="display-wide text-[clamp(1.1rem,2vw,1.6rem)] font-bold uppercase">{name}</h1>
                  <PlatformIcons platforms={profile.platforms} />
                </div>
                <p className="mt-1 text-sm text-amber">{profile.field[locale]}</p>
                <p className="mt-2 text-sm leading-relaxed text-ink/80">{profile.about[locale]}</p>
                {profile.url && (
                  <a
                    href={profile.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-block text-sm text-amber underline"
                  >
                    {t.visitPage}
                  </a>
                )}
              </div>
            </article>

            <div className={showDesigns && showVideos ? 'profile__work' : 'profile__work profile__work--single'}>
              {showDesigns && (
                <Carousel
                  title={t.designs}
                  count={designs}
                  ratio={designRatio}
                  hold={open !== null}
                  show={shown?.list === 'designs' ? shown : undefined}
                  onOpen={
                    designItems.length
                      ? (index, el) =>
                          setOpen({ list: 'designs', index, from: el.getBoundingClientRect(), still: el.querySelector('img')?.currentSrc })
                      : undefined
                  }
                >
                  {(i) =>
                    profile.designs[i] ? (
                      <Img
                        src={profile.designs[i]}
                        sizes={DESIGN_SIZES}
                        alt={`${t.design} ${i + 1} — ${name}`}
                        draggable={false}
                        loading={i === 0 ? 'eager' : 'lazy'}
                        className="size-full object-cover"
                      />
                    ) : (
                      <div className="design-empty" style={{ '--hue': `${(i * 53 + 200) % 360}` } as React.CSSProperties}>
                        {t.design} {i + 1}
                      </div>
                    )
                  }
                </Carousel>
              )}
              {showVideos && (
                <Carousel
                  title={t.videos}
                  count={profile.videos.length}
                  ratio={9 / 16}
                  interval={4500}
                  selfTimed={(i) => Boolean(profile.videos[i].src)}
                  hold={open !== null}
                  show={shown?.list === 'videos' ? shown : undefined}
                  onOpen={
                    videoItems.length === profile.videos.length
                      ? (index, el) =>
                          setOpen({
                            list: 'videos',
                            index,
                            from: el.getBoundingClientRect(),
                            startAt: el.querySelector('video')?.currentTime,
                          })
                      : undefined
                  }
                >
                  {(i, { active, near, around, playing, next }) => (
                    <VideoPlayer
                      video={profile.videos[i]}
                      index={i}
                      active={active && !open}
                      near={near}
                      still={around}
                      onEnded={playing ? next : undefined}
                    />
                  )}
                </Carousel>
              )}
            </div>
          </div>
        </div>

        <CallToAction subject={services[index].title} />

        {open?.list === 'designs' && (
          <MediaLightbox label={t.designs} items={designItems} ratio={designRatio} open={open} caption={() => name} onClose={closed} />
        )}
        {open?.list === 'videos' && (
          <MediaLightbox
            label={t.videos}
            items={videoItems}
            ratio={9 / 16}
            open={open}
            caption={(i) => `${profile.videos[i].title[locale]} — ${name}`}
            onClose={closed}
          />
        )}
      </main>
    </ServiceShell>
  );
}
