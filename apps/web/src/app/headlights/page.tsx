import type { Metadata } from 'next';
import { apiSafe, SITE, type Product } from '@/lib/api';
import { CategoryView } from '@/components/category';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'خرید هدلایت LED خودرو — همه پایه‌ها و سری‌ها',
  description: 'همه‌ی هدلایت‌های LED در پایه‌های H1، H4، H7، H11، HB3 و HB4. سری کن‌باس، بای‌لد لنزدار، مینی بدون فن و سه‌حالته.',
  alternates: { canonical: `${SITE}/headlights` },
};

export default async function Page() {
  const products = await apiSafe<Product[]>('/catalog/products?kind=HEADLIGHT', [], { revalidate: 300 });
  return (
    <CategoryView
      title="همه هدلایت‌های LED"
      intro="برای پیدا کردن سریع‌تر از فیلتر پایه یا سری استفاده کنید. اگر پایه‌ی خودروی خود را نمی‌دانید، صفحه‌ی خودرویتان را ببینید."
      products={products}
      crumb="همه هدلایت‌ها"
      canonical={`${SITE}/headlights`}
    />
  );
}
