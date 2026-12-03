import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SERVICES } from '@/lib/content';
import { sectionParams, sectionsOf } from '@/lib/routes';
import { sectionMetadata } from '@/lib/seo';
import SectionView from '@/components/service/SectionView';

export const dynamicParams = false;

type Params = { params: Promise<{ slug: string; section: string }> };

export function generateStaticParams() {
  return sectionParams();
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug, section } = await params;
  return sectionMetadata('en', slug, section);
}

export default async function SectionPage({ params }: Params) {
  const { slug, section } = await params;
  const index = SERVICES.findIndex((s) => s.slug === slug);
  if (index < 0 || !sectionsOf(slug).includes(section)) notFound();
  return <SectionView key={`${slug}/${section}`} index={index} section={section} />;
}
