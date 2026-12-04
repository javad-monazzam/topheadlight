import type { Metadata } from 'next';
import { apiSafe, SITE, type Product } from '@/lib/api';
import { CategoryView } from '@/components/category';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'لوازم جانبی هدلایت — مبدل کن‌باس، لنز پروژکتور و پولیش چراغ',
  description: 'مبدل کن‌باس، مقاومت موازی، لنز پروژکتور، دسته‌سیم رله و کیت پولیش چراغ. قطعاتی که مشکلات بعد از نصب هدلایت را حل می‌کنند.',
  alternates: { canonical: `${SITE}/accessories` },
};

export default async function Page() {
  const products = await apiSafe<Product[]>('/catalog/products?kind=ACCESSORY', [], { revalidate: 300 });
  return (
    <CategoryView
      title="لوازم جانبی نصب هدلایت"
      intro="بیشتر مشکلات بعد از نصب — خطای داشبورد، چشمک زدن، نور پخش‌شده یا افت ولتاژ — با یکی از این قطعات حل می‌شود."
      products={products}
      crumb="لوازم جانبی"
      canonical={`${SITE}/accessories`}
    />
  );
}
