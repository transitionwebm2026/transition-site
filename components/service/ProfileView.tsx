'use client';

import Link from 'next/link';
import { sectionPath } from '@/lib/routes';
import { useLocale } from '@/lib/useLocale';
import { PROFILES, type Category } from '@/lib/work';
import CallToAction from './CallToAction';
import Carousel from './Carousel';
import PlatformIcons from './PlatformIcons';
import Portrait from './Portrait';
import ServiceShell from './ServiceShell';
import VideoPlayer from './VideoPlayer';

/** Tiles shown while a profile has no designs yet. PLACEHOLDER. */
const EMPTY_DESIGNS = 5;

/**
 * One doctor / client. The first screen is two columns of equal height: the photo with a few words under it, and
 * beside it their designs above their videos, both turning. How the page was run follows below.
 */
export default function ProfileView({ index, category, id }: { index: number; category: Category; id: string }) {
  const { locale, t, services } = useLocale();
  const profile = PROFILES[category].find((p) => p.id === id)!;
  const designs = profile.designs.length || EMPTY_DESIGNS;
  const name = profile.name[locale];

  return (
    <ServiceShell index={index}>
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 bg-void/80" />
      <main className="relative">
        <div className="profile">
          <Link href={sectionPath(locale, services[index].slug, category)} className="profile__back">
            {t.profilesBack}
          </Link>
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
              <Carousel title={t.designs} count={designs} ratio={4 / 5}>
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
              <Carousel title={t.videos} count={profile.videos.length} ratio={9 / 16} interval={4500} selfTimed={(i) => Boolean(profile.videos[i].src)}>
                {(i, { active, near, playing, next }) => (
                  <VideoPlayer video={profile.videos[i]} index={i} active={active} near={near} onEnded={playing ? next : undefined} />
                )}
              </Carousel>
            </div>
          </div>
        </div>

        <section aria-labelledby="managed" className="mx-auto max-w-[40rem] px-5 pt-[clamp(3rem,10vh,6rem)]">
          <h2 id="managed" className="font-mono text-[11px] tracking-[0.35em] text-muted uppercase">
            {t.managed}
          </h2>
          <dl className="mt-6 grid grid-cols-3 gap-px bg-line text-center">
            {profile.stats.map((s) => (
              <div key={s.label.en} className="flex flex-col-reverse bg-void/80 px-2 py-4">
                <dt className="mt-1 text-xs text-muted">{s.label[locale]}</dt>
                <dd className="display-wide text-2xl font-bold text-amber">
                  <bdi>{s.value}</bdi>
                </dd>
              </div>
            ))}
          </dl>
          <ol className="mt-6 space-y-3">
            {profile.story.map((step, k) => (
              <li key={k} className="grid grid-cols-[2rem_1fr] gap-2 leading-relaxed text-ink/85">
                <span className="font-mono text-[11px] leading-7 text-amber">{String(k + 1).padStart(2, '0')}</span>
                {step[locale]}
              </li>
            ))}
          </ol>
        </section>
        <CallToAction subject={services[index].title} />
      </main>
    </ServiceShell>
  );
}
