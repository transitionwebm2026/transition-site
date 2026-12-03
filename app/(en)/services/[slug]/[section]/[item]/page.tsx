import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SERVICES } from '@/lib/content';
import { isCategory, itemParams, itemsOf } from '@/lib/routes';
import { itemMetadata } from '@/lib/seo';
import ItemView from '@/components/service/ItemView';

export const dynamicParams = false;

type Params = { params: Promise<{ slug: string; section: string; item: string }> };

export function generateStaticParams() {
  return itemParams();
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug, section, item } = await params;
  return itemMetadata('en', slug, section, item);
}

export default async function ItemPage({ params }: Params) {
  const { slug, section, item } = await params;
  const index = SERVICES.findIndex((s) => s.slug === slug);
  if (index < 0 || !isCategory(section) || !itemsOf(slug, section).includes(item)) notFound();
  return <ItemView key={`${slug}/${section}/${item}`} index={index} slug={slug} category={section} id={item} />;
}
