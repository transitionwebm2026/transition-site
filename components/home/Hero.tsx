'use client';

import { useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';
import { useGSAP } from '@gsap/react';
import { useLocale } from '@/lib/useLocale';
import { useStore } from '@/lib/store';
import { createExposure, type Exposure } from './exposure';
import HeroTitle from './HeroTitle';

gsap.registerPlugin(ScrollTrigger, SplitText, ScrambleTextPlugin, useGSAP);

/** Seconds from the shutter starting to open to the first letter: the iris is opening over the word. */
const REVEAL_DELAY = 0.75;
/** Scroll distance (fraction of the hero's height) over which the hero hands over to the scene. */
const EXIT = '+=38%';

/**
 * Scene 1 overlay: real HTML text over the canvas. The word comes into focus letter by letter as the intro's
 * iris opens on it (see ./exposure.ts), the descriptor decodes, the tagline sharpens; scrolling dissolves it.
 */
export default function Hero() {
  const { locale, t, company } = useLocale();
  const root = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const word = useRef<HTMLSpanElement>(null);
  const descriptor = useRef<HTMLSpanElement>(null);
  const tagline = useRef<HTMLParagraphElement>(null);

  useGSAP(
    (_, contextSafe) => {
      const fades = gsap.utils.toArray<HTMLElement>('[data-hero-fade], [data-hero-cue]');
      let exposure: Exposure | null = null;

      // contextSafe: the reveal runs later (from a store subscription) but must still be reverted on unmount.
      const reveal = contextSafe!(() => {
        const s = useStore.getState();
        if (s.reducedMotion) {
          word.current!.dataset.static = '';
          gsap.fromTo([title.current, tagline.current, ...fades], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.8 });
          return;
        }
        // `?off=exposure` (profiling): the plain word, to measure what the effect costs.
        if (s.off.has('exposure')) word.current!.dataset.static = '';
        else {
          exposure = createExposure(word.current!, {
            blurScale: s.isTouch || s.tier <= 1 ? 0.5 : 1,
            idle: !s.shotMode,
          });
          exposure.setOut(exit.progress);
        }

        const words = SplitText.create(tagline.current, { type: 'words' });
        const tl = gsap.timeline({ delay: REVEAL_DELAY });
        exposure?.reveal(tl, 0);
        // The descriptor decodes like a signal locking on (its real text stays available to screen readers).
        // Latin only: scrambling would break the joined Arabic script.
        if (locale === 'en') {
          tl.to(
            descriptor.current,
            {
              duration: 1.5,
              ease: 'none',
              scrambleText: { text: company.descriptor, chars: 'ABCDEFGHIKLMNOPRSTUVWXYZ0123456789', revealDelay: 0.45, speed: 0.55 },
            },
            0.55,
          );
        }
        tl.from('[data-hero-fade]', { autoAlpha: 0, duration: 0.6, ease: 'power2.out' }, 0.55)
          // The tagline sharpens word by word, like the lens settling after the title.
          .from(
            words.words,
            { autoAlpha: 0, filter: 'blur(10px)', yPercent: 35, duration: 1.4, ease: 'expo.out', stagger: 0.07, clearProps: 'filter' },
            1.15,
          )
          .from('[data-hero-cue]', { autoAlpha: 0, y: 12, duration: 1.1, ease: 'power3.out' }, 1.6);
        if (s.shotMode) tl.progress(1);
      });

      // Hand over to the scene as the visitor starts scrolling: the frame drifts up, the small type fades, and the
      // word loses focus (the exposure owns the h1; reduced motion just fades it).
      gsap.to('[data-hero-content]', {
        y: -48,
        ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top top', end: EXIT, scrub: true },
      });
      gsap.to('[data-hero-out]', {
        autoAlpha: 0,
        ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top top', end: EXIT, scrub: true },
      });
      // The scrim goes first: once the section starts to leave, its lower edge would show as a dark band.
      gsap.to('[data-hero-scrim]', {
        autoAlpha: 0,
        ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top top', end: '+=12%', scrub: true },
      });
      const exit = ScrollTrigger.create({
        trigger: root.current,
        start: 'top top',
        end: EXIT,
        onUpdate: (self) => {
          if (exposure) exposure.setOut(self.progress);
          else gsap.set(word.current, { autoAlpha: 1 - self.progress });
        },
      });

      let unsub = () => {};
      if (useStore.getState().started) reveal();
      else
        unsub = useStore.subscribe((s, prev) => {
          if (s.started && !prev.started) {
            unsub();
            reveal();
          }
        });
      return () => {
        unsub();
        exposure?.destroy();
      };
    },
    { scope: root },
  );

  return (
    <section ref={root} aria-labelledby="hero-title" className="absolute inset-x-0 top-0 h-svh">
      <div
        data-hero-content
        className="relative isolate flex h-full flex-col justify-end px-[clamp(1rem,5vw,5rem)] pb-[clamp(10.5rem,23vh,12.5rem)]"
      >
        {/* Contrast scrim behind the text (-z-10 inside this isolated stacking context); fades out first. */}
        <div
          data-hero-scrim
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_70%_55%_at_10%_95%,rgba(7,6,13,0.8),rgba(7,6,13,0.3)_55%,transparent_78%)] rtl:-scale-x-100"
        />
        <div data-hero-out>
          <p data-hero-fade className="font-mono text-[11px] tracking-[0.35em] text-muted uppercase">
            <span className="sr-only">{company.descriptor}</span>
            <span ref={descriptor} aria-hidden="true">
              {company.descriptor}
            </span>
          </p>
        </div>
        <h1
          id="hero-title"
          ref={title}
          className="mt-5"
        >
          <span className="sr-only">{company.name}</span>
          <HeroTitle ref={word} />
        </h1>
        <div data-hero-out className="mt-7 flex flex-wrap items-end justify-between gap-8">
          <p ref={tagline} className="max-w-[30ch] text-[clamp(1.05rem,1.55vw,1.4rem)] leading-snug text-ink/85">
            {company.tagline}
          </p>
        </div>
        <div data-hero-out aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-[clamp(1.25rem,5vh,3rem)]">
          <div data-hero-cue className="flex flex-col items-center gap-2">
            <span className="font-mono text-[11px] tracking-[0.3em] whitespace-nowrap text-ink/85 uppercase">{t.scrollDown}</span>
            <svg viewBox="0 0 24 24" className="scroll-arrow size-5 text-amber">
              <path d="M12 4v15M6 13.5l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      </div>
    </section>
  );
}
