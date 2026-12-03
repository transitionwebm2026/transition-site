'use client';

import Link from 'next/link';
import { useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { useGSAP } from '@gsap/react';
import { homePath } from '@/lib/i18n';
import { useLocale } from '@/lib/useLocale';
import { useStore } from '@/lib/store';
import { goToService, serviceHref } from '@/lib/transition';
import ServiceShell, { whenStarted } from './ServiceShell';
import SpaceCards from './SpaceCards';
import LogoGallery from './LogoGallery';
import CallToAction from './CallToAction';

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);

const pad = (n: number) => String(n).padStart(2, '0');

/** Service page: the two ways in (medical / others) over the parked hologram, then what the service is. */
export default function ServiceView({ index }: { index: number }) {
  const { locale, t, company, services, approach } = useLocale();
  const service = services[index];
  const next = services[(index + 1) % services.length];
  const root = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  useGSAP(
    (_, contextSafe) => {
      const reveal = contextSafe!(() => {
        const s = useStore.getState();
        const items = gsap.utils.toArray<HTMLElement>('[data-reveal]');
        if (s.reducedMotion) {
          gsap.from([title.current, ...items], { autoAlpha: 0, duration: 0.8 });
          return;
        }
        // words + chars: each word stays an unbreakable unit (chars alone let lines wrap mid-word).
        // Arabic letters join, so it rises word by word.
        const split =
          locale === 'ar'
            ? SplitText.create(title.current, { type: 'words', mask: 'words' }).words
            : SplitText.create(title.current, { type: 'words,chars', mask: 'chars' }).chars;
        const tl = gsap.timeline({ delay: 0.35 });
        tl.from(split, { yPercent: 115, duration: 1.4, ease: 'expo.out', stagger: 0.035 }).from(
          '[data-hero-fade]',
          { autoAlpha: 0, y: 14, duration: 1.1, ease: 'power3.out', stagger: 0.1 },
          0.25,
        );
        if (s.shotMode) tl.progress(1);
        items.forEach((el) =>
          gsap.from(el, {
            autoAlpha: 0,
            y: 28,
            duration: 1.1,
            ease: 'power3.out',
            scrollTrigger: { trigger: el, start: 'top 88%' },
          }),
        );
      });
      return whenStarted(reveal);
    },
    { scope: root },
  );

  const toNext = (e: React.MouseEvent) => {
    e.preventDefault();
    goToService(next.slug);
  };

  return (
    <div ref={root}>
      <ServiceShell index={index}>
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_90%_75%_at_50%_55%,rgba(7,6,13,0.72),rgba(7,6,13,0.9))]"
        />
        <main className="relative px-[clamp(1rem,5vw,5rem)]">
        <section className="entry">
          <Link
            data-hero-fade
            href={`${homePath(locale)}?ring=${service.slug}`}
            scroll={false}
            className="entry__back font-mono text-[11px] tracking-[0.3em] text-muted uppercase transition-colors hover:text-ink"
          >
            {t.backToRing}
          </Link>
          <p data-hero-fade className="font-mono text-[11px] tracking-[0.35em] text-amber uppercase">
            {t.service}{' '}
            <bdi dir="ltr">
              {pad(index + 1)} <span className="text-muted">/ {pad(services.length)}</span>
            </bdi>
          </p>
          <h1 ref={title} className="display-wide mt-2 max-w-[18ch] text-[clamp(1.5rem,min(4.4vw,6.4vh),3.8rem)] leading-[1] font-bold uppercase">
            {service.title}
          </h1>
          <p data-hero-fade className="mt-[1.4vh] max-w-[38ch] leading-relaxed text-ink/80 max-md:text-sm">
            {service.description}
          </p>
          {service.slug === 'branding' ? <LogoGallery /> : <SpaceCards key={service.slug} slug={service.slug} />}
        </section>

        <section aria-label={service.title} className="mx-auto max-w-[40rem] pt-[clamp(3rem,10vh,6rem)]">
          <p data-reveal className="text-[clamp(1.1rem,1.6vw,1.35rem)] leading-relaxed text-ink/85">
            {service.intro}
          </p>
        </section>

        <section aria-labelledby="deliver" className="mx-auto max-w-[40rem] py-[clamp(4rem,12vh,8rem)]">
          <h2 id="deliver" data-reveal className="font-mono text-[11px] tracking-[0.35em] text-muted uppercase">
            {t.deliver}
          </h2>
          <ul className="mt-8 grid gap-x-10 sm:grid-cols-2">
            {service.deliverables.map((d, i) => (
              <li key={d} data-reveal className="flex items-baseline gap-4 border-t border-line py-5">
                <span className="font-mono text-[11px] text-amber">{pad(i + 1)}</span>
                <span className="text-lg">{d}</span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="approach" className="mx-auto max-w-[40rem] py-[clamp(4rem,12vh,8rem)]">
          <h2 id="approach" data-reveal className="font-mono text-[11px] tracking-[0.35em] text-muted uppercase">
            {t.how}
          </h2>
          <ol className="mt-8 space-y-10">
            {approach.map((step, i) => (
              <li key={step.title} data-reveal className="grid grid-cols-[3rem_1fr] gap-4">
                <span className="display-wide text-2xl font-semibold text-amber">{pad(i + 1)}</span>
                <div>
                  <h3 className="display-wide text-xl font-semibold uppercase">{step.title}</h3>
                  <p className="mt-2 leading-relaxed text-ink/75">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <CallToAction subject={service.title} />

        <section className="mx-auto max-w-[40rem] py-[clamp(4rem,14vh,9rem)]">
          <p data-reveal className="font-mono text-[11px] tracking-[0.35em] text-muted uppercase">
            {t.nextService}
          </p>
          <Link
            data-reveal
            href={serviceHref(next.slug, locale)}
            onClick={toNext}
            className="group mt-4 flex items-end gap-5"
          >
            <span className="display-wide text-[clamp(1.8rem,4.4vw,3.6rem)] leading-none font-bold uppercase transition-colors group-hover:text-amber">
              {next.title}
            </span>
            <span className="mb-2 h-px w-10 bg-amber transition-all duration-300 group-hover:w-20" aria-hidden="true" />
          </Link>
        </section>

        <footer className="mx-auto max-w-[40rem] border-t border-line pt-8 pb-44 font-mono text-[11px] tracking-[0.25em] text-muted uppercase">
          © {company.name} — {company.descriptor}
        </footer>
        </main>
      </ServiceShell>
    </div>
  );
}
