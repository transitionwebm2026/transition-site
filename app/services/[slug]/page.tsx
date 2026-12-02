import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { COMPANY, SERVICES } from '@/lib/content';
import ServiceView from '@/components/service/ServiceView';

export const dynamicParams = false;

export function generateStaticParams() {
  return SERVICES.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const service = SERVICES.find((s) => s.slug === slug);
  if (!service) return {};
  return { title: `${service.title} — ${COMPANY.name}`, description: service.description };
}

export default async function ServicePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const index = SERVICES.findIndex((s) => s.slug === slug);
  if (index < 0) notFound();
  return <ServiceView key={slug} index={index} />;
}
