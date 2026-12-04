import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { api, apiSafe, SITE, type Product } from '@/lib/api';
import { CategoryView } from '@/components/category';

export const revalidate = 300;
type Props = { params: Promise<{ slug: string }> };
type SeriesDetail = { slug: string; name: string; intro: string | null; products: Product[] };

const get = async (slug: string) => {
  try { return await api<SeriesDetail>(`/catalog/series/${slug}`, { revalidate: 300 }); }
  catch { return null; }
};

export async function generateStaticParams() {
  const u = await apiSafe<{ series: { slug: string }[] }>('/catalog/urls', { series: [] }, { revalidate: 3600 });
  return u.series.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const s = await get(slug);
  if (!s) return { title: 'سری پیدا نشد' };
  return {
    title: `هدلایت LED ${s.name} — قیمت و خرید`,
    description: `خرید هدلایت LED سری ${s.name} در پایه‌های مختلف، با گارانتی تعویض و ارسال به سراسر ایران.`,
    alternates: { canonical: `${SITE}/series/${s.slug}` },
  };
}

export default async function SeriesPage({ params }: Props) {
  const { slug } = await params;
  const s = await get(slug);
  if (!s) notFound();
  return (
    <CategoryView
      title={`هدلایت LED سری ${s.name}`}
      intro={s.intro}
      products={s.products}
      crumb={s.name}
      canonical={`${SITE}/series/${s.slug}`}
    />
  );
}
