'use client';

import { useRef, useState, type ReactNode } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { getLenis } from '@/lib/scroll';
import { useStore } from '@/lib/store';
import { useLocale } from '@/lib/useLocale';
import type { Brand } from '@/lib/work';
import Img from '../ui/Img';
import ScrollCue from '../ui/ScrollCue';

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** Scroll distance of the assembly, in viewport heights per layer. */
const STEP_VH = 55;
/** Share of the scroll where the layers dock, then where the stack turns to face the visitor. */
const DOCK = [0.08, 0.72] as const;
const TURN = [0.76, 0.94] as const;
/** The exploded view: tilt and twist (deg) and the gap between plates (share of the logo's width). */
const VIEW = { tilt: 58, twist: -38, gap: 0.2 };

/** How wide the layers show: .stack is at most 34rem, and the finished card grows up to 1.7× (`grow`). */
const LAYER_SIZES = '(min-width: 1536px) 925px, (min-width: 768px) 60vw, 80vw';
/** The lettering in its panel, and the logo on the mockups. */
const SPECIMEN_SIZES = '(min-width: 640px) 400px, 85vw';
const MOCKUP_SIZES = '(min-width: 640px) 220px, 55vw';

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) => t * t * (3 - 2 * t);

/** A dark ground takes light lines on the stationery; a light one, dark lines. */
const isDark = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 128;
};

/**
 * The logo taken apart: its layers float one above another in 3D, drop one by one onto a card in the logo's own
 * ground colour as the page scrolls, and the finished card swings round to face the visitor.
 */
function LayerStage({ brand, heading }: { brand: Brand; heading: ReactNode }) {
  const { locale, t } = useLocale();
  const reduced = useStore((s) => s.reducedMotion);
  const root = useRef<HTMLDivElement>(null);
  const stack = useRef<HTMLDivElement>(null);
  const trigger = useRef<ScrollTrigger | null>(null);
  const [step, setStep] = useState(0);
  const [complete, setComplete] = useState(false);
  const count = brand.layers.length;
  /** Scroll progress at which layer `i` (≥ 1) has landed. */
  const landed = (i: number) => DOCK[0] + ((DOCK[1] - DOCK[0]) * i) / Math.max(1, count - 1);

  useGSAP(
    () => {
      if (reduced) return;
      const plates = gsap.utils.toArray<HTMLElement>('.stack-plate', stack.current);
      const ground = stack.current!.querySelector<HTMLElement>('.stack-ground')!;
      // Once it faces the visitor the card is flat, so it can take the stage whatever the logo's shape: a wide logo
      // grows, a tall one shrinks to clear the title and the caption. (The card is the logo plus .stack-ground's margin.)
      let grow = 1.12;
      const measure = () => {
        const s = stack.current!;
        const stage = s.parentElement!;
        const roomW = stage.clientWidth * (window.innerWidth >= 768 ? 0.56 : 0.92);
        grow = Math.min(1.7, roomW / (s.offsetWidth * 1.16), (stage.clientHeight * 0.86) / (s.offsetHeight * 1.24));
      };
      const render = (p: number) => {
        const flat = ease(clamp01((p - TURN[0]) / (TURN[1] - TURN[0])));
        const gap = stack.current!.offsetWidth * VIEW.gap;
        const span = (DOCK[1] - DOCK[0]) / Math.max(1, count - 1);
        const heights = plates.map((_, i) => (i ? (1 - ease(clamp01((p - landed(i) + span) / span))) * i * gap : 0));
        // Keep what is still floating centred in the stage.
        const middle = Math.max(...heights) / 2;
        // The card stays just under the bottom layer.
        ground.style.transform = `translateZ(${(-middle - 2).toFixed(1)}px)`;
        let docked = 0;
        plates.forEach((plate, i) => {
          const down = p >= landed(i) - 0.002;
          if (i && down) docked = i;
          plate.style.transform = `translateZ(${(heights[i] - middle + i * (1 - flat) * 0.5).toFixed(1)}px)`;
          plate.style.setProperty('--glass', (i && down ? 0 : 0.75 * (1 - flat)).toFixed(3));
          plate.classList.toggle('is-docked', i ? down : flat > 0.5);
        });
        const drift = clamp01(p / TURN[0]) * 14;
        stack.current!.style.transform = `rotateX(${VIEW.tilt * (1 - flat)}deg) rotateZ(${(VIEW.twist + drift) * (1 - flat)}deg) scale(${(1 + (grow - 1) * flat).toFixed(3)})`;
        setStep(Math.min(count - 1, docked + (p > DOCK[0] && docked < count - 1 ? 1 : 0)));
        setComplete(flat > 0.98);
      };
      const st = ScrollTrigger.create({
        trigger: root.current,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => render(self.progress),
        onRefresh: (self) => {
          measure();
          render(self.progress);
        },
      });
      trigger.current = st;
      measure();
      render(st.progress);
    },
    { scope: root, dependencies: [reduced, brand] },
  );

  const jump = (i: number) => {
    const st = trigger.current;
    if (!st) return;
    const y = st.start + (i ? landed(i) : DOCK[0]) * (st.end - st.start);
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(y, { duration: 1.2 });
    else window.scrollTo({ top: y, behavior: 'smooth' });
  };

  const plates = (
    <div
      ref={stack}
      className={`stack ${complete ? 'is-complete' : ''}`}
      style={{ aspectRatio: `${brand.width} / ${brand.height}`, '--ground': brand.ground, '--brand': brand.colors[0].hex } as React.CSSProperties}
    >
      <div aria-hidden="true" className="stack-ground" />
      {brand.layers.map((l, i) => (
        <div key={l.src} className="stack-plate" style={{ '--glow': l.glow } as React.CSSProperties}>
          <Img src={l.src} sizes={LAYER_SIZES} fetchPriority="high" />
        </div>
      ))}
    </div>
  );

  // The heading above already names the brand; under it, what the brand is for.
  const title = <p className="relative z-10 mt-1 text-center text-sm text-muted">{brand.field[locale]}</p>;

  if (reduced) {
    return (
      <div className="px-[clamp(1rem,5vw,5rem)] pt-28">
        {heading}
        {title}
        <div className="stack-stage mt-6 h-[50svh]">{plates}</div>
      </div>
    );
  }

  return (
    <div ref={root} className="relative" style={{ height: `${100 + count * STEP_VH}svh` }}>
      <div className="sticky top-0 flex h-svh flex-col overflow-hidden pt-[var(--header-h)] pb-[7.5rem] md:pb-12">
        {heading}
        {title}
        <div className="relative min-h-0 flex-1">
          <div role="img" aria-label={brand.name[locale]} className="stack-stage absolute inset-0">
            {plates}
          </div>
          {/* Desktop: every layer by name; pick one to jump to it. */}
          <ol className="absolute top-1/2 right-[clamp(1rem,5vw,5rem)] flex -translate-y-1/2 flex-col gap-3 max-md:hidden">
            {brand.layers.map((l, i) => (
              <li key={l.src}>
                <button
                  type="button"
                  onClick={() => jump(i)}
                  aria-current={i === step && !complete ? 'step' : undefined}
                  className={`flex items-center gap-3 text-sm transition-colors ${i <= step ? 'text-ink' : 'text-muted'}`}
                >
                  <span
                    aria-hidden="true"
                    className="size-2.5 rounded-full transition-shadow"
                    style={{ background: l.glow, boxShadow: i === step && !complete ? `0 0 12px 3px ${l.glow}` : 'none' }}
                  />
                  {l.label[locale]}
                </button>
              </li>
            ))}
          </ol>
        </div>
        <div className="relative z-10 text-center max-md:pl-24">
          <p key={complete ? 'done' : step} className="rise-in font-semibold" style={{ color: complete ? undefined : brand.layers[step].glow }}>
            {complete ? t.assembled : brand.layers[step].label[locale]}
          </p>
          <p dir="ltr" className="mt-1 font-mono text-[11px] tracking-[0.3em] text-muted uppercase">
            {String(complete ? count : step + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
          </p>
          {!complete && <ScrollCue label={t.scrollToAssemble} className="mt-2" />}
        </div>
      </div>
    </div>
  );
}

/** The rest of the identity: colours, lettering, and the logo on things, always on its own ground. */
function Identity({ brand }: { brand: Brand }) {
  const { locale, t } = useLocale();
  const root = useRef<HTMLDivElement>(null);
  const { ground } = brand;
  const main = brand.colors[0].hex;
  const rule = isDark(ground) ? 'rgb(255 255 255 / 0.18)' : 'rgb(0 0 0 / 0.14)';

  useGSAP(
    () => {
      if (useStore.getState().reducedMotion) return;
      gsap.utils.toArray<HTMLElement>('[data-group]', root.current).forEach((group) => {
        gsap.from(group.querySelectorAll('[data-item]'), {
          autoAlpha: 0,
          y: 60,
          rotateX: -35,
          transformPerspective: 900,
          duration: 1.1,
          ease: 'expo.out',
          stagger: 0.09,
          scrollTrigger: { trigger: group, start: 'top 85%' },
        });
      });
    },
    { scope: root },
  );

  const label = 'font-mono text-[11px] tracking-[0.35em] text-muted uppercase';
  const img = (src: string, className: string, sizes = MOCKUP_SIZES) => (
    <Img src={src} sizes={sizes} loading="lazy" className={`object-contain ${className}`} />
  );

  return (
    <div ref={root} className="mx-auto flex max-w-4xl flex-col gap-16 px-[clamp(1rem,5vw,5rem)] py-16">
      <section data-group>
        <h3 className={label}>{t.colors}</h3>
        <ul className="mt-8 flex flex-wrap justify-center gap-x-8 gap-y-6">
          {brand.colors.map((c) => (
            <li key={c.hex} data-item className="flex flex-col items-center gap-3 text-center">
              <span aria-hidden="true" className="swatch" style={{ '--swatch': c.hex } as React.CSSProperties} />
              <span className="text-sm">{c.name[locale]}</span>
              <bdi dir="ltr" className="font-mono text-[11px] text-muted">
                {c.hex}
              </bdi>
            </li>
          ))}
        </ul>
      </section>

      <section data-group>
        <h3 className={label}>{t.type}</h3>
        <ul className={`mt-8 grid gap-4 ${brand.type.length > 1 ? 'sm:grid-cols-2' : 'mx-auto w-full max-w-md'}`}>
          {brand.type.map((f) => (
            <li key={f.specimen} data-item className="holo-panel flex flex-col overflow-hidden">
              <span className="specimen" style={{ background: ground }}>
                {img(f.specimen, 'max-h-full max-w-full', SPECIMEN_SIZES)}
              </span>
              <span className="p-5">
                <span className="block">{f.style[locale]}</span>
                <span className="text-sm text-muted">{f.role[locale]}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section data-group>
        <h3 className={label}>{t.inUse}</h3>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2">
          {brand.applications ? (
            brand.applications.map((src) => (
              <li key={src} data-item className="mockup">
                {img(src, 'size-full object-cover')}
              </li>
            ))
          ) : (
            <>
              {/* Business card */}
              <li data-item className="mockup" aria-hidden="true">
                <div className="grid aspect-[1.75] w-3/5 place-items-center rounded-lg [transform:rotateX(18deg)_rotateY(-24deg)_rotateZ(4deg)]" style={{ background: ground }}>
                  {img(brand.logo, 'h-3/5 w-4/5')}
                </div>
              </li>
              {/* App icon */}
              <li data-item className="mockup" aria-hidden="true">
                <div
                  className="grid aspect-square w-[34%] place-items-center rounded-[26%] [transform:rotateY(22deg)_rotateX(8deg)]"
                  style={{ background: `linear-gradient(160deg, ${ground}, color-mix(in srgb, ${ground} 88%, ${main}))` }}
                >
                  {img(brand.icon, 'size-[70%]')}
                </div>
              </li>
              {/* Letterhead */}
              <li data-item className="mockup" aria-hidden="true">
                <div className="flex h-4/5 flex-col gap-[6%] p-[7%] [aspect-ratio:0.72] [transform:rotateX(14deg)_rotateY(20deg)_rotateZ(-5deg)]" style={{ background: ground }}>
                  {img(brand.mark, 'h-[16%] w-1/3 object-left')}
                  {[80, 95, 88, 92, 60].map((w) => (
                    <span key={w} className="h-[2.5%] rounded-full" style={{ width: `${w}%`, background: rule }} />
                  ))}
                  <span className="mt-auto h-[3%] w-full" style={{ background: main }} />
                </div>
              </li>
              {/* Social post */}
              <li data-item className="mockup" aria-hidden="true">
                <div
                  className="grid aspect-square h-3/4 place-items-center rounded-xl [transform:rotateY(-20deg)_rotateX(6deg)]"
                  style={{ background: `radial-gradient(circle at 25% 20%, color-mix(in srgb, ${main} 30%, ${ground}), ${ground} 70%)` }}
                >
                  {img(brand.logo, 'size-3/4')}
                </div>
              </li>
            </>
          )}
        </ul>
      </section>
    </div>
  );
}

/** One brand: assembled from its layers, then shown as a whole identity. */
export default function BrandShowcase({ brand, heading }: { brand: Brand; heading: ReactNode }) {
  return (
    <article>
      <LayerStage brand={brand} heading={heading} />
      <Identity brand={brand} />
    </article>
  );
}
