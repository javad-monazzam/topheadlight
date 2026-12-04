import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { api, apiSafe, SITE, type Product } from '@/lib/api';
import { CategoryView } from '@/components/category';

export const revalidate = 300;
type Props = { params: Promise<{ slug: string }> };
type BaseDetail = {
  slug: string; code: string; usage: string | null; intro: string | null;
  products: Product[]; cars: { slug: string; name: string }[];
};

const get = async (slug: string) => {
  try { return await api<BaseDetail>(`/catalog/bases/${slug}`, { revalidate: 300 }); }
  catch { return null; }
};

export async function generateStaticParams() {
  const u = await apiSafe<{ bases: { slug: string }[] }>('/catalog/urls', { bases: [] }, { revalidate: 3600 });
  return u.bases.map((b) => ({ slug: b.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const b = await get(slug);
  if (!b) return { title: 'پایه پیدا نشد' };
  return {
    title: `هدلایت LED پایه ${b.code}${b.usage ? ` — ${b.usage}` : ''}`,
    description: `خرید هدلایت LED با پایه ${b.code}. سری کن‌باس، بای‌لد لنزدار و مینی با قیمت روز، گارانتی ۱۸ ماه تعویض و ارسال به سراسر ایران.`,
    alternates: { canonical: `${SITE}/base/${b.slug}` },
  };
}

export default async function BasePage({ params }: Props) {
  const { slug } = await params;
  const b = await get(slug);
  if (!b) notFound();
  return (
    <CategoryView
      title={`هدلایت LED پایه ${b.code}`}
      intro={b.intro}
      products={b.products}
      cars={b.cars}
      crumb={`پایه ${b.code}`}
      canonical={`${SITE}/base/${b.slug}`}
    />
  );
}
