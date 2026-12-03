import { siFacebook, siInstagram, siTiktok } from 'simple-icons';
import type { Platform } from '@/lib/work';

const ICONS: Record<Platform, { path: string; title: string }> = { instagram: siInstagram, facebook: siFacebook, tiktok: siTiktok };

export default function PlatformIcons({ platforms, className = '' }: { platforms: readonly Platform[]; className?: string }) {
  return (
    <ul className={`flex gap-3 text-ink/80 ${className}`}>
      {platforms.map((x) => (
        <li key={x}>
          <svg role="img" aria-label={ICONS[x].title} viewBox="0 0 24 24" className="size-4" fill="currentColor">
            <path d={ICONS[x].path} />
          </svg>
        </li>
      ))}
    </ul>
  );
}
