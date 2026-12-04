import type { MetadataRoute } from 'next';
import { apiSafe, SITE } from '@/lib/api';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const u = await apiSafe<{
    cars: { slug: string }[]; bases: { slug: string }[];
    series: { slug: string }[]; products: { slug: string; stock: number; updatedAt: string | null; image: string | null }[];
  }>('/catalog/urls', { cars: [], bases: [], series: [], products: [] }, { revalidate: 3600 });

  const now = new Date();
  return [
    { url: `${SITE}/`, changeFrequency: 'daily', priority: 1, lastModified: now },
    { url: `${SITE}/headlights`, changeFrequency: 'daily', priority: 0.9, lastModified: now },
    { url: `${SITE}/accessories`, changeFrequency: 'weekly', priority: 0.7, lastModified: now },
    // صفحات خودرو بالاترین قصد خرید را دارند
    ...u.cars.map((c) => ({ url: `${SITE}/headlight/${c.slug}`, changeFrequency: 'weekly' as const, priority: 0.9, lastModified: now })),
    ...u.bases.map((b) => ({ url: `${SITE}/base/${b.slug}`, changeFrequency: 'weekly' as const, priority: 0.8, lastModified: now })),
    ...u.series.map((s) => ({ url: `${SITE}/series/${s.slug}`, changeFrequency: 'weekly' as const, priority: 0.8, lastModified: now })),
    ...u.products.map((p) => ({
      url: `${SITE}/product/${p.slug}`,
      changeFrequency: 'weekly' as const,
      priority: p.stock > 0 ? 0.7 : 0.4,
      lastModified: p.updatedAt ? new Date(p.updatedAt) : now,
      ...(p.image ? { images: [`${SITE}${p.image}`] } : {}),
    })),
  ];
}
