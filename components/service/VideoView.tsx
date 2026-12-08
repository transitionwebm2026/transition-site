'use client';

import Link from 'next/link';
import { itemPath, sectionPath } from '@/lib/routes';
import { useLocale } from '@/lib/useLocale';
import { VIDEOS, type Category } from '@/lib/work';
import ShareButton from '../ui/ShareButton';
import CallToAction from './CallToAction';
import ServiceShell from './ServiceShell';
import VideoPoster, { useVideoPopup } from './VideoPoster';

/** One video on its own page: the address to send to someone. */
export default function VideoView({ index, category, id }: { index: number; category: Category; id: string }) {
  const { locale, t, services } = useLocale();
  const slug = services[index].slug;
  const videos = VIDEOS[category];
  const at = videos.findIndex((v) => v.id === id);
  const video = videos[at];
  const { show, popup } = useVideoPopup([video]);
  const href = (step: number) => itemPath(locale, slug, category, videos[(at + step + videos.length) % videos.length].id);

  return (
    <ServiceShell index={index} back={{ href: sectionPath(locale, slug, category), label: t.allVideos }}>
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 bg-void/85" />
      <main className="relative">
        <div className="video-page">
          <h1 className="display-wide text-lg font-semibold uppercase">{video.title[locale]}</h1>
          <div className="video-page__stage">
            <div className="reel-screen is-active">
              <VideoPoster video={video} index={at} active onOpen={show} />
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
        {popup}
      </main>
    </ServiceShell>
  );
}
