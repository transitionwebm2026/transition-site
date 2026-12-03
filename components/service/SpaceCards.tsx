'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef } from 'react';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import { useStore } from '@/lib/store';
import { categoryHref } from '@/lib/transition';
import { useLocale } from '@/lib/useLocale';
import { CATEGORIES, type Category } from '@/lib/work';
import { whenStarted } from './ServiceShell';

gsap.registerPlugin(useGSAP);

/** What floats above each planet: a medical cross, or a spark of many things. */
const EMBLEM: Record<Category, string> = {
  medical: 'M9 2h6v7h7v6h-7v7H9v-7H2V9h7z',
  others: 'M12 1l2.6 8.4L23 12l-8.4 2.6L12 23l-2.6-8.4L1 12l8.4-2.6z',
};

function tilt(e: React.PointerEvent<HTMLElement>) {
  if (e.pointerType !== 'mouse') return;
  const el = e.currentTarget;
  const b = el.getBoundingClientRect();
  const x = (e.clientX - b.left) / b.width;
  const y = (e.clientY - b.top) / b.height;
  el.style.setProperty('--ry', `${(x - 0.5) * 22}deg`);
  el.style.setProperty('--rx', `${(0.5 - y) * 18}deg`);
  el.style.setProperty('--mx', `${x * 100}%`);
  el.style.setProperty('--my', `${y * 100}%`);
}

function untilt(e: React.PointerEvent<HTMLElement>) {
  for (const v of ['--rx', '--ry', '--mx', '--my']) e.currentTarget.style.removeProperty(v);
}

/**
 * The two ways into a service, as 3D portals: each holds its own planet with an orbit and a moon. They fly in from
 * deep space, tilt toward the pointer, and the chosen one rushes at the camera before its page opens.
 */
export default function SpaceCards({ slug }: { slug: string }) {
  const { locale, t } = useLocale();
  const router = useRouter();
  const root = useRef<HTMLUListElement>(null);
  const leaving = useRef(false);

  useGSAP(
    (_, contextSafe) => {
      const cards = gsap.utils.toArray<HTMLElement>('li', root.current);
      if (useStore.getState().reducedMotion || useStore.getState().shotMode) return;
      gsap.set(cards, { autoAlpha: 0 });
      return whenStarted(
        contextSafe!(() => {
          gsap.fromTo(
            cards,
            { autoAlpha: 0, z: -1400, rotateY: (i: number) => (i ? -75 : 75), y: 90 },
            { autoAlpha: 1, z: 0, rotateY: 0, y: 0, duration: 1.8, ease: 'expo.out', stagger: 0.14, delay: 0.35 },
          );
        }),
      );
    },
    { scope: root },
  );

  const choose = (category: Category, i: number) => (e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (leaving.current) return;
    leaving.current = true;
    const href = categoryHref(slug, category, locale);
    if (useStore.getState().reducedMotion) {
      router.push(href);
      return;
    }
    const cards = gsap.utils.toArray<HTMLElement>('li', root.current);
    gsap.to(cards[1 - i], { autoAlpha: 0, z: -700, duration: 0.5, ease: 'power2.in' });
    gsap.to(cards[i], { z: 650, rotateY: i ? 14 : -14, autoAlpha: 0, duration: 0.7, ease: 'power3.in', onComplete: () => router.push(href) });
  };

  return (
    <ul ref={root} aria-label={t.choose} className="space-cards">
      {CATEGORIES.map((category, i) => (
        <li key={category}>
          <Link
            href={categoryHref(slug, category, locale)}
            onClick={choose(category, i)}
            onPointerMove={tilt}
            onPointerLeave={untilt}
            className={`space-card space-card--${category}`}
          >
            <span className="space-card__body">
              <span aria-hidden="true" className="space-card__hull">
                <span className="space-card__sky" />
                <span className="space-card__glare" />
              </span>
              <span aria-hidden="true" className="space-card__system">
                <span className="space-card__planet" />
                <span className="space-card__orbit">
                  <i />
                </span>
                <span className="space-card__orbit space-card__orbit--outer">
                  <i />
                </span>
                <svg viewBox="0 0 24 24" className="space-card__emblem">
                  <path d={EMBLEM[category]} fill="currentColor" />
                </svg>
              </span>
              <span className="space-card__label">
                <span className="display-wide block text-[clamp(1.15rem,3vw,2rem)] font-bold uppercase">{t.categories[category]}</span>
                <span className="mt-2 flex items-center justify-center gap-2 font-mono text-[10px] tracking-[0.3em] text-ink/70 uppercase">
                  {t.enter}
                  <span aria-hidden="true" className="space-card__beam" />
                </span>
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
