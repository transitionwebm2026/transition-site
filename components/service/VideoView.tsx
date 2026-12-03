'use client';

import Link from 'next/link';
import { itemPath, sectionPath } from '@/lib/routes';
import { useLocale } from '@/lib/useLocale';
import { VIDEOS, type Category } from '@/lib/work';
import ShareButton from '../ui/ShareButton';
import CallToAction from './CallToAction';
import ServiceShell from './ServiceShell';
import VideoPlayer from './VideoPlayer';

/** One video on its own page: the address to send to someone. */
export default function VideoView({ index, category, id }: { index: number; category: Category; id: string }) {
  const { locale, t, services } = useLocale();
  const slug = services[index].slug;
  const videos = VIDEOS[category];
  const at = videos.findIndex((v) => v.id === id);
  const video = videos[at];
  const href = (step: number) => itemPath(locale, slug, category, videos[(at + step + videos.length) % videos.length].id);

  return (
    <ServiceShell index={index}>
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 bg-void/85" />
      <main className="relative">
        <div className="video-page">
          <Link href={sectionPath(locale, slug, category)} className="font-mono text-[11px] tracking-[0.3em] text-muted uppercase hover:text-ink">
            {t.videosBack}
          </Link>
          <h1 className="display-wide mt-2 text-lg font-semibold uppercase">{video.title[locale]}</h1>
          <div className="video-page__stage">
            <div className="reel-screen is-active">
              <VideoPlayer video={video} index={at} active />
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link href={href(-1)} className="chip">
              {t.previous}
            </Link>
            <ShareButton path={itemPath(locale, slug, category, id)} title={video.title[locale]} />
            <Link href={href(1)} className="chip">
              {t.next}
            </Link>
          </div>
        </div>
        <CallToAction subject={services[index].title} />
      </main>
    </ServiceShell>
  );
}
