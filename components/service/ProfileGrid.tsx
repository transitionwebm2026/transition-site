'use client';

import Link from 'next/link';
import { useRef } from 'react';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import { itemPath } from '@/lib/routes';
import { useStore } from '@/lib/store';
import { useLocale } from '@/lib/useLocale';
import type { Category, Profile } from '@/lib/work';
import PlatformIcons from './PlatformIcons';
import Portrait from './Portrait';
import { whenStarted } from './ServiceShell';

gsap.registerPlugin(useGSAP);

/** The pages we run, as crew badges: photo in its orbit, name, field, platforms. Each opens the profile. */
export default function ProfileGrid({ profiles, category }: { profiles: readonly Profile[]; category: Category }) {
  const { locale, t } = useLocale();
  const root = useRef<HTMLUListElement>(null);

  useGSAP(
    (_, contextSafe) => {
      const s = useStore.getState();
      if (s.reducedMotion || s.shotMode) return;
      const cards = gsap.utils.toArray<HTMLElement>(':scope > li', root.current);
      gsap.set(cards, { autoAlpha: 0 });
      return whenStarted(
        contextSafe!(() => {
          gsap.fromTo(
            cards,
            { autoAlpha: 0, y: 70, z: -500, rotateX: -30, transformPerspective: 1000 },
            { autoAlpha: 1, y: 0, z: 0, rotateX: 0, duration: 1.3, ease: 'expo.out', stagger: 0.09, delay: 0.15, clearProps: 'transform' },
          );
        }),
      );
    },
    { scope: root, dependencies: [profiles] },
  );

  return (
    <ul ref={root} className={`badges badges--${category}`} style={{ '--rows': Math.ceil(profiles.length / (profiles.length > 6 ? 4 : 3)) } as React.CSSProperties}>
      {profiles.map((p) => (
        <li key={p.id}>
          <Link href={itemPath(locale, 'social-media', category, p.id)} className="badge">
            <span aria-hidden="true" className="badge__slot" />
            <span className="badge__portrait">
              <span className="badge__photo">
                {/* .badge__portrait is at most 6.5rem wide. */}
                <Portrait src={p.photo} alt="" sizes="104px" />
              </span>
            </span>
            <span className="display-wide badge__name">{p.name[locale]}</span>
            <span className="badge__field">{p.field[locale]}</span>
            <PlatformIcons platforms={p.platforms} className="badge__platforms" />
            <span className="badge__open">{t.viewProfile}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
