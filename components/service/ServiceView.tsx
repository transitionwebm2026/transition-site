'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { useGSAP } from '@gsap/react';
import { APPROACH, COMPANY, SERVICES } from '@/lib/content';
import { getLenis } from '@/lib/scroll';
import { useStore } from '@/lib/store';
import { RING } from '@/lib/timeline';
import { goToService, homeEntry, serviceHref } from '@/lib/transition';
import NebulaBackdrop from '../static/NebulaBackdrop';
import SoundToggle from '../ui/SoundToggle';

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);

const pad = (n: number) => String(n).padStart(2, '0');
const ringHref = (slug: string) => `/?ring=${slug}`;

/**
 * Service page. The 3D scene stays alive behind it: the camera is parked at this service's hologram
 * (symbol on the right on landscape, upper half on portrait); the content sits on the left over a scrim.
 */
export default function ServiceView({ index }: { index: number }) {
  const service = SERVICES[index];
  const next = SERVICES[(index + 1) % SERVICES.length];
  const root = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const dim = useRef<HTMLDivElement>(null);
  const webgl = useStore((s) => s.webgl);

  // Park the scene at this hologram. A fresh load (journey not in the ring yet) snaps instead of flying.
  useEffect(() => {
    const st = useStore.getState();
    const fresh = st.progress < RING.start - 0.01;
    st.setProgress(RING.start);
    useStore.setState((s) => ({
      mode: 'service',
      serviceIndex: index,
      hovered: -1,
      snapId: fresh ? s.snapId + 1 : s.snapId,
    }));
    getLenis()?.scrollTo(0, { immediate: true, force: true });
    requestAnimationFrame(() => ScrollTrigger.refresh());
  }, [index]);

  useGSAP(
    (_, contextSafe) => {
      // Portrait: once the content scrolls up over the symbol, dim the 3D layer so text stays readable.
      gsap.to(dim.current, {
        opacity: 1,
        ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top top', end: '+=45%', scrub: true },
      });

      const reveal = contextSafe!(() => {
        const s = useStore.getState();
        const items = gsap.utils.toArray<HTMLElement>('[data-reveal]');
        if (s.reducedMotion) {
          gsap.from([title.current, ...items], { autoAlpha: 0, duration: 0.8 });
          return;
        }
        // words + chars: each word stays an unbreakable unit (chars alone let lines wrap mid-word).
        const chars = SplitText.create(title.current, { type: 'words,chars', mask: 'chars' });
        const tl = gsap.timeline({ delay: 0.35 });
        tl.from(chars.chars, { yPercent: 115, duration: 1.4, ease: 'expo.out', stagger: 0.035 }).from(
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
      if (useStore.getState().started) {
        reveal();
        return;
      }
      const unsub = useStore.subscribe((s, prev) => {
        if (s.started && !prev.started) {
          unsub();
          reveal();
        }
      });
      return unsub;
    },
    { scope: root },
  );

  const toNext = (e: React.MouseEvent) => {
    e.preventDefault();
    goToService(next.slug);
  };

  return (
    <div ref={root}>
      {/* No WebGL: a static glow with the mark stands in for the hologram. */}
      {webgl === false && (
        <>
          <NebulaBackdrop focus="right" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/mark-1024.png"
            alt=""
            aria-hidden="true"
            width={1024}
            height={614}
            className="pointer-events-none fixed top-[22svh] left-1/2 w-[min(70vw,26rem)] -translate-x-1/2 opacity-25 drop-shadow-[0_0_30px_rgba(255,180,92,0.4)] md:top-1/2 md:left-[74%] md:-translate-y-1/2"
          />
        </>
      )}
      {/* Legibility scrim: content side darkened, the hologram side left clear. */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[linear-gradient(180deg,transparent_0%,transparent_30%,rgba(7,6,13,0.82)_55%,rgba(7,6,13,0.95)_100%)] md:bg-[linear-gradient(90deg,rgba(7,6,13,0.94)_0%,rgba(7,6,13,0.72)_40%,transparent_68%)]"
      />
      <div ref={dim} aria-hidden="true" className="pointer-events-none fixed inset-0 bg-void/85 opacity-0 md:hidden" />

      <header className="fixed inset-x-0 top-0 z-40 flex items-center justify-between px-[clamp(1rem,5vw,5rem)] py-[clamp(1rem,3.5vh,2rem)]">
        <Link href="/" onClick={() => (homeEntry.target = 'top')} className="-m-2 p-2" aria-label={`${COMPANY.name} — home`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/mark-1024.png" alt="" width={1024} height={614} className="h-6 w-auto md:h-7" />
        </Link>
        <div className="flex items-center gap-[clamp(1.25rem,3vw,2.5rem)]">
          <SoundToggle />
          <Link
            href={ringHref(service.slug)}
            scroll={false}
            className="group -m-2 flex items-center gap-3 p-2 font-mono text-[11px] tracking-[0.35em] uppercase"
          >
            <span className="h-px w-6 bg-ink/40 transition-all duration-300 group-hover:w-10 group-hover:bg-amber" />
            All services
          </Link>
        </div>
      </header>

      <main className="relative px-[clamp(1rem,5vw,5rem)]">
        <section className="flex min-h-svh max-w-[40rem] flex-col justify-end pt-[46svh] pb-16 md:justify-center md:pt-28 md:pb-24">
          <Link
            data-hero-fade
            href={ringHref(service.slug)}
            scroll={false}
            className="mb-10 w-fit font-mono text-[11px] tracking-[0.3em] text-muted uppercase transition-colors hover:text-ink"
          >
            ← Back to the ring
          </Link>
          <p data-hero-fade className="font-mono text-[11px] tracking-[0.35em] text-amber uppercase">
            Service {pad(index + 1)} <span className="text-muted">/ {pad(SERVICES.length)}</span>
          </p>
          <h1
            ref={title}
            className="display-wide mt-5 text-[clamp(2.1rem,5vw,4.6rem)] leading-[0.95] font-bold uppercase"
          >
            {service.title}
          </h1>
          <p data-hero-fade className="mt-7 max-w-[34ch] text-[clamp(1.05rem,1.5vw,1.3rem)] leading-relaxed text-ink/85">
            {service.intro}
          </p>
        </section>

        <section aria-labelledby="deliver" className="max-w-[40rem] py-[clamp(4rem,12vh,8rem)]">
          <h2 id="deliver" data-reveal className="font-mono text-[11px] tracking-[0.35em] text-muted uppercase">
            What we deliver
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

        <section aria-labelledby="approach" className="max-w-[40rem] py-[clamp(4rem,12vh,8rem)]">
          <h2 id="approach" data-reveal className="font-mono text-[11px] tracking-[0.35em] text-muted uppercase">
            How we work
          </h2>
          <ol className="mt-8 space-y-10">
            {APPROACH.map((step, i) => (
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

        <section className="max-w-[40rem] py-[clamp(4rem,14vh,9rem)]">
          <p data-reveal className="font-mono text-[11px] tracking-[0.35em] text-muted uppercase">
            Next service
          </p>
          <Link
            data-reveal
            href={serviceHref(next.slug)}
            onClick={toNext}
            className="group mt-4 flex items-end gap-5"
          >
            <span className="display-wide text-[clamp(1.8rem,4.4vw,3.6rem)] leading-none font-bold uppercase transition-colors group-hover:text-amber">
              {next.title}
            </span>
            <span className="mb-2 h-px w-10 bg-amber transition-all duration-300 group-hover:w-20" aria-hidden="true" />
          </Link>
        </section>

        <footer className="max-w-[40rem] border-t border-line py-8 font-mono text-[11px] tracking-[0.25em] text-muted uppercase">
          © {COMPANY.name} — {COMPANY.descriptor}
        </footer>
      </main>
    </div>
  );
}
