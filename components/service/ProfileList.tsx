'use client';

import { useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { siFacebook, siInstagram, siTiktok } from 'simple-icons';
import { useStore } from '@/lib/store';
import { useLocale } from '@/lib/useLocale';
import type { Platform, Profile } from '@/lib/work';
import { whenStarted } from './ServiceShell';

gsap.registerPlugin(ScrollTrigger, useGSAP);

const ICONS: Record<Platform, { path: string; title: string }> = { instagram: siInstagram, facebook: siFacebook, tiktok: siTiktok };

/** Social pages we ran: each one a panel that swings up out of the dark as it is reached. */
export default function ProfileList({ profiles }: { profiles: readonly Profile[] }) {
  const { locale, t } = useLocale();
  const root = useRef<HTMLOListElement>(null);

  useGSAP(
    (_, contextSafe) => {
      if (useStore.getState().reducedMotion || useStore.getState().shotMode) return;
      return whenStarted(
        contextSafe!(() => {
          gsap.utils.toArray<HTMLElement>('[data-panel]', root.current).forEach((panel) => {
            gsap.from(panel, {
              autoAlpha: 0,
              y: 120,
              rotateX: -24,
              z: -260,
              transformPerspective: 1100,
              duration: 1.3,
              ease: 'expo.out',
              scrollTrigger: { trigger: panel, start: 'top 86%' },
            });
            gsap.from(panel.querySelectorAll('[data-tile]'), {
              autoAlpha: 0,
              scale: 0.6,
              rotateY: 60,
              duration: 0.9,
              ease: 'back.out(1.4)',
              stagger: 0.07,
              scrollTrigger: { trigger: panel, start: 'top 60%' },
            });
          });
        }),
      );
    },
    { scope: root, dependencies: [profiles] },
  );

  return (
    <ol ref={root} className="mx-auto flex max-w-4xl flex-col gap-10 md:gap-16">
      {profiles.map((p, i) => (
        <li key={i}>
          <article data-panel className="holo-panel p-5 md:p-8">
            <header className="flex flex-wrap items-center gap-4">
              <span className="holo-avatar">
                {p.avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.avatar} alt="" className="size-full rounded-full object-cover" />
                ) : (
                  <span aria-hidden="true">{i + 1}</span>
                )}
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="display-wide text-lg font-semibold uppercase md:text-2xl">{p.name[locale]}</h2>
                <p className="mt-1 text-sm text-muted">{p.field[locale]}</p>
              </div>
              <ul className="flex gap-3 text-ink/80">
                {p.platforms.map((x) => (
                  <li key={x}>
                    <svg role="img" aria-label={ICONS[x].title} viewBox="0 0 24 24" className="size-5" fill="currentColor">
                      <path d={ICONS[x].path} />
                    </svg>
                  </li>
                ))}
              </ul>
            </header>

            <dl className="mt-6 grid grid-cols-3 gap-px bg-line text-center">
              {p.stats.map((s) => (
                <div key={s.label.en} className="flex flex-col-reverse bg-void/80 px-2 py-4">
                  <dt className="mt-1 text-xs text-muted">{s.label[locale]}</dt>
                  <dd className="display-wide text-2xl font-bold text-amber">
                    <bdi>{s.value}</bdi>
                  </dd>
                </div>
              ))}
            </dl>

            <div className="mt-6 grid gap-6 md:grid-cols-[1fr_1.1fr]">
              <div>
                <h3 className="font-mono text-[11px] tracking-[0.3em] text-muted uppercase">{t.managed}</h3>
                <ol className="mt-4 space-y-3">
                  {p.story.map((step, k) => (
                    <li key={k} className="grid grid-cols-[2rem_1fr] gap-2 leading-relaxed text-ink/85">
                      <span className="font-mono text-[11px] leading-7 text-amber">{String(k + 1).padStart(2, '0')}</span>
                      {step[locale]}
                    </li>
                  ))}
                </ol>
                {p.url && (
                  <a href={p.url} target="_blank" rel="noopener noreferrer" className="mt-5 inline-block text-sm text-amber underline">
                    {t.visitPage}
                  </a>
                )}
              </div>
              <ul aria-label={t.posts} className="grid grid-cols-3 gap-2 [perspective:700px]">
                {Array.from({ length: 6 }, (_, k) => (
                  <li key={k} data-tile className="holo-tile">
                    {p.posts?.[k] && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.posts[k]} alt="" loading="lazy" className="size-full object-cover" />
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </article>
        </li>
      ))}
    </ol>
  );
}
