'use client';

import { Volume2, VolumeX } from 'lucide-react';
import { setSound } from '@/lib/audio/control';
import { useStore } from '@/lib/store';
import { useLocale } from '@/lib/useLocale';

/** Sound on/off, in both headers. Hidden on the static (no-WebGL) site, which has no sound. */
export default function SoundToggle() {
  const { t } = useLocale();
  const on = useStore((s) => s.soundOn);
  const webgl = useStore((s) => s.webgl);
  if (webgl === false) return null;
  return (
    <button
      type="button"
      aria-pressed={on}
      data-sound-toggle
      aria-label={t.sound}
      // Must run inside the click: browsers only start audio from a user gesture.
      onClick={() => setSound(!on)}
      className={`group -m-2 flex items-center gap-2.5 p-2 font-mono text-[11px] tracking-[0.35em] uppercase transition-colors ${
        on ? 'text-amber' : 'text-ink/60 hover:text-ink'
      }`}
    >
      {on ? <Volume2 aria-hidden="true" className="size-5 md:hidden" /> : <VolumeX aria-hidden="true" className="size-5 md:hidden" />}
      <span aria-hidden="true" className="max-md:hidden">
        <span className={`sound-bars ${on ? 'is-on' : ''}`}>
          <i />
          <i />
          <i />
          <i />
        </span>
      </span>
      <span aria-hidden="true" className="max-md:hidden">
        {t.sound}
      </span>
    </button>
  );
}
