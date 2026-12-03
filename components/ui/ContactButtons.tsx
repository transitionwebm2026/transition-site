'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { siWhatsapp } from 'simple-icons';
import { CONTACT, whatsappHref } from '@/lib/content';
import { homePath } from '@/lib/i18n';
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
    <svg aria-hidden="true" viewBox="0 0 88 48" className="h-12 w-[5.5rem] overflow-visible max-md:h-9 max-md:w-16">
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

/**
 * On phones, text scrolls under the buttons: they leave while the page is read downwards and return on the way
 * back up, at the top and at the very end.
 */
function useTucked(enabled: boolean) {
  const [tucked, setTucked] = useState(false);
  useEffect(() => {
    setTucked(false);
    if (!enabled) return;
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const end = y + window.innerHeight >= document.documentElement.scrollHeight - 80;
      if (y < 60 || end) setTucked(false);
      else if (Math.abs(y - last) < 8) return;
      else setTucked(y > last);
      last = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [enabled]);
  return tucked;
}

/** WhatsApp and phone call, stacked bottom left on every page in both languages (client request). */
export default function ContactButtons() {
  const { locale, t } = useLocale();
  const visible = useStore((s) => s.started || s.shotMode);
  const flat = useStore((s) => s.webgl === false);
  // Not on the 3D journey: there the scroll moves the camera, and nothing runs under the buttons.
  const journey = usePathname() === homePath(locale) && !flat;
  const tucked = useTucked(!journey);
  return (
    <div
      dir="ltr"
      data-contact
      className={`fixed bottom-[clamp(1.25rem,5vh,3rem)] left-[clamp(0.75rem,4.5vw,4.6rem)] z-40 flex flex-col gap-2 transition duration-500 focus-within:!translate-y-0 focus-within:!opacity-100 max-md:gap-0.5 ${
        visible ? 'opacity-100' : 'pointer-events-none opacity-0'
      } ${tucked ? 'max-md:pointer-events-none max-md:translate-y-6 max-md:!opacity-0' : ''}`}
    >
      <a href={whatsappHref()} target="_blank" rel="noopener noreferrer" aria-label={t.whatsapp} className="satellite [--glow:#3ee07f]">
        <Satellite icon={siWhatsapp.path} />
      </a>
      <a href={`tel:${CONTACT.phone}`} aria-label={t.call} className="satellite satellite--late [--glow:var(--color-amber)]">
        <Satellite icon={PHONE} />
      </a>
    </div>
  );
}
