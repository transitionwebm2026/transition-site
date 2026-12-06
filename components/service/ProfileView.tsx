'use client';

import { useState } from 'react';
import { sectionPath } from '@/lib/routes';
import { useLocale } from '@/lib/useLocale';
import { PROFILES, type Category } from '@/lib/work';
import CallToAction from './CallToAction';
import Carousel from './Carousel';
import MediaLightbox, { type LightboxOpen } from './MediaLightbox';
import PlatformIcons from './PlatformIcons';
import Portrait from './Portrait';
import ServiceShell from './ServiceShell';
import VideoPlayer from './VideoPlayer';

/** Tiles shown while a profile has no designs yet. PLACEHOLDER. */
const EMPTY_DESIGNS = 5;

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
                <Portrait src={profile.photo} alt={name} />
              </div>
              <div className="profile__words">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h1 className="display-wide text-[clamp(1.1rem,2vw,1.6rem)] font-bold uppercase">{name}</h1>
                  <PlatformIcons platforms={profile.platforms} />
                </div>
                <p className="mt-1 text-sm text-amber">{profile.field[locale]}</p>
                <p className="mt-2 text-sm leading-relaxed text-ink/80">{profile.about[locale]}</p>
                {profile.url && (
                  <a href={profile.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm text-amber underline">
                    {t.visitPage}
                  </a>
                )}
              </div>
            </article>

            <div className="profile__work">
              <Carousel
                title={t.designs}
                count={designs}
                ratio={designRatio}
                hold={open !== null}
                show={shown?.list === 'designs' ? shown : undefined}
                onOpen={designItems.length ? (index, el) => setOpen({ list: 'designs', index, from: el.getBoundingClientRect() }) : undefined}
              >
                {(i) =>
                  profile.designs[i] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={profile.designs[i]} alt={`${t.design} ${i + 1} — ${name}`} draggable={false} loading="lazy" className="size-full object-cover" />
                  ) : (
                    <div className="design-empty" style={{ '--hue': `${(i * 53 + 200) % 360}` } as React.CSSProperties}>
                      {t.design} {i + 1}
                    </div>
                  )
                }
              </Carousel>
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
                        setOpen({ list: 'videos', index, from: el.getBoundingClientRect(), startAt: el.querySelector('video')?.currentTime })
                    : undefined
                }
              >
                {(i, { active, near, playing, next }) => (
                  <VideoPlayer video={profile.videos[i]} index={i} active={active && !open} near={near} onEnded={playing ? next : undefined} />
                )}
              </Carousel>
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
