'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { siWhatsapp } from 'simple-icons';
import { CONTACT } from '@/lib/content';
import { useStore } from '@/lib/store';
import { useLocale } from '@/lib/useLocale';

/** Handset outline (24×24). */
const PHONE =
  'M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1 11.4 11.4 0 0 0 .57 3.6 1 1 0 0 1-.25 1z';

/** A solar wing: its frame and the cell dividers, `x` = left edge. */
const wing = (x: number) => `M${x} 13h22v18h-22zM${x + 7.33} 13v18M${x + 14.67} 13v18M${x} 22h22`;

/** A little satellite: hexagonal body carrying the icon, a solar wing on each side. */
function Satellite({ icon }: { icon: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 88 48" className="h-12 w-[5.5rem] overflow-visible">
      <g className="satellite-wings">
        <path d={wing(1)} className="satellite-wing" />
        <path d={wing(65)} className="satellite-wing" />
        <path d="M23 22h4M61 22h4" className="satellite-strut" />
      </g>
      <path d="M44 1 61 11.5v25L44 47 27 36.5v-25z" className="satellite-body" />
      <path d={icon} transform="translate(34 14) scale(0.8333)" fill="currentColor" />
      <circle cx="44" cy="7" r="1.4" className="satellite-beacon" />
    </svg>
  );
}

/** True while the page is being scrolled (and shortly after). */
function useScrolling() {
  const [scrolling, setScrolling] = useState(false);
  useEffect(() => {
    let timer = 0;
    const onScroll = () => {
      setScrolling(true);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setScrolling(false), 700);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.clearTimeout(timer);
    };
  }, []);
  return scrolling;
}

/** WhatsApp and phone call, stacked bottom left on every page in both languages (client request). */
export default function ContactButtons() {
  const { t } = useLocale();
  const visible = useStore((s) => s.started || s.shotMode);
  // On phones the text of the service pages runs under the buttons: they step back while it moves.
  const scrolling = useScrolling();
  const aside = usePathname().includes('/services/') && scrolling;
  return (
    <div
      dir="ltr"
      className={`fixed bottom-[clamp(1.25rem,5vh,3rem)] left-[clamp(0.75rem,4.5vw,4.6rem)] z-40 flex flex-col gap-2 transition-opacity duration-700 ${
        visible ? 'opacity-100' : 'pointer-events-none opacity-0'
      } ${aside ? 'max-md:pointer-events-none max-md:!opacity-15' : ''}`}
    >
      <a
        href={`https://wa.me/${CONTACT.whatsapp.replace(/\D/g, '')}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t.whatsapp}
        className="satellite [--glow:#3ee07f]"
      >
        <Satellite icon={siWhatsapp.path} />
      </a>
      <a href={`tel:${CONTACT.phone}`} aria-label={t.call} className="satellite satellite--late [--glow:var(--color-amber)]">
        <Satellite icon={PHONE} />
      </a>
    </div>
  );
}
