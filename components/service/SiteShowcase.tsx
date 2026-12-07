'use client';

import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { getLenis } from '@/lib/scroll';
import shotSizes from '@/lib/siteShots.json';
import { useStore } from '@/lib/store';
import { useLocale } from '@/lib/useLocale';
import type { Site } from '@/lib/work';
import Img from '../ui/Img';
import { whenStarted } from './ServiceShell';

gsap.registerPlugin(ScrollTrigger, useGSAP);

type Device = 'phone' | 'desktop';

/** The widths a page is laid out at inside each device (CSS px). */
const PAGE_WIDTH: Record<Device, number> = { phone: 390, desktop: 1280 };
/** How wide the screen of each device shows: full size in the viewer, and as a thumbnail on the shelf. */
const SCREEN_SIZES: Record<Device, string> = { phone: '(min-width: 768px) 390px, 90vw', desktop: '(min-width: 768px) 80vw, 100vw' };
const THUMB_SIZES: Record<Device, string> = { phone: '120px', desktop: '340px' };

/**
 * A phone or a browser window with the site inside. `live` frames the real site, over its first screen while it loads.
 * Sites that refuse framing scroll through their screenshots instead, and thumbnails show the first screen only.
 */
function DeviceView({ site, device, live }: { site: Site; device: Device; live: boolean }) {
  const { locale } = useLocale();
  const screen = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState<{ scale: number; height: number } | null>(null);
  const width = PAGE_WIDTH[device];
  const image = `/work/sites/${site.shots}-${device}`;
  const cover = `${image}-cover.webp`;
  const framed = live && site.embed !== false;

  useEffect(() => {
    const el = screen.current!;
    // Layout size, so the entrance transform does not disturb the measure.
    const measure = () => {
      const scale = el.clientWidth / width;
      if (scale > 0) setFit({ scale, height: el.clientHeight / scale });
    };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  const style = fit ? { width, height: fit.height, transform: `scale(${fit.scale})` } : { visibility: 'hidden' as const };

  return (
    <div className={`device device--${device}`}>
      {device === 'desktop' && (
        <div aria-hidden="true" className="device-bar">
          <i />
          <i />
          <i />
        </div>
      )}
      <div ref={screen} className="device-screen">
        {framed ? (
          <>
            <Img src={cover} sizes={SCREEN_SIZES[device]} className="absolute inset-x-0 top-0 w-full" />
            <iframe
              key={device}
              src={site.proxy ? `/api/site-proxy?url=${encodeURIComponent(site.url)}` : site.url}
              title={site.name[locale]}
              className="device-page"
              style={style}
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
              allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
              referrerPolicy="strict-origin-when-cross-origin"
            />
          </>
        ) : live ? (
          <div key={device} className="size-full overflow-y-auto overscroll-contain" data-lenis-prevent tabIndex={0}>
            {shotSizes[site.shots][device].map(([w, h], i) => (
              <Img
                key={i}
                src={`${image}-${i + 1}.webp`}
                sizes={SCREEN_SIZES[device]}
                alt={i === 0 ? site.name[locale] : ''}
                width={w}
                height={h}
                loading="lazy"
                className="h-auto w-full"
              />
            ))}
          </div>
        ) : (
          <Img src={cover} sizes={THUMB_SIZES[device]} loading="lazy" className="w-full" />
        )}
      </div>
    </div>
  );
}

const pill = 'rounded-full border px-4 py-1.5 text-sm transition-colors';

/** One site, full screen, in a device that swings in; phone or desktop at will. */
function Viewer({ site, first, onClose }: { site: Site; first: Device; onClose: () => void }) {
  const { locale, t } = useLocale();
  const dialog = useRef<HTMLDialogElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const [device, setDevice] = useState<Device>(first);

  useEffect(() => {
    const el = dialog.current!;
    if (!el.open) el.showModal();
    getLenis()?.stop();
    return () => void getLenis()?.start();
  }, []);

  useGSAP(
    () => {
      if (useStore.getState().reducedMotion) return;
      gsap.fromTo(
        body.current,
        { autoAlpha: 0, rotateY: -55, z: -700, y: 80, transformPerspective: 1400 },
        { autoAlpha: 1, rotateY: 0, z: 0, y: 0, duration: 1.2, ease: 'expo.out', clearProps: 'transform' },
      );
    },
    { dependencies: [device] },
  );

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-label={site.name[locale]}
      data-lenis-prevent
      className="fixed inset-0 m-0 h-svh max-h-none w-full max-w-none bg-void/95 p-0 text-ink backdrop:bg-void/80"
    >
      <div className="flex h-full flex-col gap-3 p-3 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="display-wide text-base font-semibold uppercase md:text-xl">{site.name[locale]}</h2>
            <p className="text-xs text-muted">{site.field[locale]}</p>
          </div>
          <div className="flex items-center gap-2">
            {(['phone', 'desktop'] as const).map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={device === d}
                onClick={() => setDevice(d)}
                className={`${pill} ${device === d ? 'border-amber bg-amber text-void' : 'border-line text-ink/80 hover:border-amber'}`}
              >
                {t[d]}
              </button>
            ))}
            <button type="button" onClick={() => dialog.current?.close()} className={`${pill} border-line hover:border-amber`}>
              {t.close}
            </button>
          </div>
        </div>
        <div className="min-h-0 flex-1 [container-type:size]">
          <div ref={body} className="flex size-full items-center justify-center">
            <DeviceView site={site} device={device} live />
          </div>
        </div>
        <div className="flex flex-col items-center gap-1.5 text-center">
          {site.embed === false && <p className="text-xs text-muted">{t.previewNote}</p>}
          <a
            href={site.url}
            target="_blank"
            rel="noopener noreferrer"
            className={site.embed === false ? `${pill} border-amber bg-amber text-void` : 'text-sm text-amber underline'}
          >
            {t.openSite}
          </a>
        </div>
      </div>
    </dialog>
  );
}

/** Websites we built: an orderly shelf of devices; opening one puts the live site in your hand. */
export default function SiteShowcase({ sites, device }: { sites: readonly Site[]; device: Device }) {
  const { locale, t } = useLocale();
  const root = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState<number | null>(null);

  useGSAP(
    (_, contextSafe) => {
      if (useStore.getState().reducedMotion || useStore.getState().shotMode) return;
      const items = gsap.utils.toArray<HTMLElement>('li[data-site]', root.current);
      gsap.set(items, { autoAlpha: 0 });
      return whenStarted(
        contextSafe!(() => {
          gsap.fromTo(
            items,
            { autoAlpha: 0, y: 90, z: -400, rotateY: 35, transformPerspective: 1100 },
            { autoAlpha: 1, y: 0, z: 0, rotateY: 0, duration: 1.4, ease: 'expo.out', stagger: 0.12, delay: 0.2, clearProps: 'transform' },
          );
        }),
      );
    },
    { scope: root },
  );

  return (
    <>
      <ul ref={root} className="mx-auto flex max-w-5xl flex-wrap justify-center gap-6">
        {sites.map((site, i) => (
          <li key={site.shots} data-site className={`w-full ${device === 'phone' ? 'max-w-xs' : 'max-w-md'}`}>
            <button
              type="button"
              onClick={() => setOpen(i)}
              className="holo-panel group block w-full p-5 text-center transition-transform duration-500 hover:-translate-y-2"
            >
              <span className="device-thumb">
                <DeviceView site={site} device={device} live={false} />
              </span>
              <span className="display-wide mt-4 block text-base font-semibold uppercase">{site.name[locale]}</span>
              <span className="mt-1 block text-xs text-muted">{site.field[locale]}</span>
              <span className="mt-3 flex items-center justify-center gap-3 text-xs text-amber">
                {t.view}
                <span aria-hidden="true" className="h-px w-6 bg-amber transition-all duration-300 group-hover:w-12" />
              </span>
            </button>
          </li>
        ))}
      </ul>
      {open !== null && <Viewer site={sites[open]} first={device} onClose={() => setOpen(null)} />}
    </>
  );
}
