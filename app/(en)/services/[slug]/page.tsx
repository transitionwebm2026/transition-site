import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SERVICES } from '@/lib/content';
import { serviceMetadata } from '@/lib/seo';
import ServiceView from '@/components/service/ServiceView';

export const dynamicParams = false;

type Params = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return SERVICES.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  return serviceMetadata('en', (await params).slug);
}

export default async function ServicePage({ params }: Params) {
  const { slug } = await params;
  const index = SERVICES.findIndex((s) => s.slug === slug);
  if (index < 0) notFound();
  return <ServiceView key={slug} index={index} />;
}
