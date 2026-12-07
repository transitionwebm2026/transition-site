'use client';

import Link from 'next/link';
import { useRef } from 'react';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import { sectionPath } from '@/lib/routes';
import { useStore } from '@/lib/store';
import { useLocale } from '@/lib/useLocale';
import { BRANDS, BRAND_TILES } from '@/lib/work';
import Img from '../ui/Img';
import { whenStarted } from './ServiceShell';

gsap.registerPlugin(useGSAP);

/** Branding's way in: every logo as an app-like icon; picking one opens it taken apart into its layers. */
export default function LogoGallery() {
  const { locale, t } = useLocale();
  const root = useRef<HTMLUListElement>(null);

  useGSAP(
    (_, contextSafe) => {
      const s = useStore.getState();
      if (s.reducedMotion || s.shotMode) return;
      const tiles = gsap.utils.toArray<HTMLElement>('li', root.current);
      gsap.set(tiles, { autoAlpha: 0 });
      return whenStarted(
        contextSafe!(() => {
          gsap.fromTo(
            tiles,
            { autoAlpha: 0, scale: 0.4, rotateY: -90, transformPerspective: 900 },
            { autoAlpha: 1, scale: 1, rotateY: 0, duration: 1.2, ease: 'expo.out', stagger: 0.08, delay: 0.3, clearProps: 'transform' },
          );
        }),
      );
    },
    { scope: root },
  );

  const tiles = Math.max(BRANDS.length, BRAND_TILES);

  return (
    <ul ref={root} aria-label={t.logos} className="logo-grid" style={{ '--rows': Math.ceil(tiles / 3) } as React.CSSProperties}>
      {BRANDS.map((brand) => (
        <li key={brand.id}>
          <Link href={sectionPath(locale, 'branding', brand.id)} className="logo-tile">
            {/* Each logo on its own ground, like an app icon. */}
            <span className="logo-tile__face logo-tile__face--brand" style={{ '--face': brand.ground } as React.CSSProperties}>
              {/* 70% of a tile face, about 125px on a computer. */}
              <Img src={brand.icon} sizes="(min-width: 768px) 125px, 20vw" fetchPriority="high" />
            </span>
            <span className="logo-tile__name">
              <bdi>{brand.name[locale]}</bdi>
            </span>
          </Link>
        </li>
      ))}
      {Array.from({ length: Math.max(0, BRAND_TILES - BRANDS.length) }, (_, i) => (
        <li key={i}>
          <span className="logo-tile logo-tile--empty">
            <span className="logo-tile__face" aria-hidden="true">
              +
            </span>
            <span className="logo-tile__name">{t.logoSoon}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
