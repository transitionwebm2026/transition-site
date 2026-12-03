import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SERVICES, getContent } from '@/lib/content';
import { STRINGS } from '@/lib/i18n';
import { CATEGORIES, type Category } from '@/lib/work';
import CategoryView from '@/components/service/CategoryView';

export const dynamicParams = false;

type Params = { params: Promise<{ slug: string; category: string }> };

export function generateStaticParams() {
  return SERVICES.flatMap((s) => CATEGORIES.map((category) => ({ slug: s.slug, category })));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug, category } = await params;
  const { company, services } = getContent('en');
  const service = services.find((s) => s.slug === slug);
  if (!service) return {};
  return { title: `${service.title} · ${STRINGS.en.categories[category as Category]} — ${company.name}` };
}

export default async function CategoryPage({ params }: Params) {
  const { slug, category } = await params;
  const index = SERVICES.findIndex((s) => s.slug === slug);
  if (index < 0 || !CATEGORIES.includes(category as Category)) notFound();
  return <CategoryView key={`${slug}/${category}`} index={index} category={category as Category} />;
}
