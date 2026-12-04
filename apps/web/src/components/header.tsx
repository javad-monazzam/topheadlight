import { api, type CarListItem } from '@/lib/api';
import { SiteHeader, type NavData } from './site-header';
import { BottomNav } from './bottom-nav';
import { getShop } from '@/lib/shop';
import { phoneLink } from '@/lib/site';

/**
 * داده‌ی منو سمت سرور گرفته می‌شود (ISR، هر ۵ دقیقه).
 * اگر API در دسترس نباشد هدر با منوی ساده می‌آید، نه اینکه کل صفحه خطا بدهد.
 */
export async function Header() {
  const safe = <T,>(p: Promise<T>, fallback: T) => p.catch(() => fallback);

  const [cars, bases, series, shop] = await Promise.all([

    safe(api<CarListItem[]>('/catalog/cars', { revalidate: 300 }), []),
    safe(api<{ slug: string; code: string; usage: string | null }[]>('/catalog/bases', { revalidate: 300 }), []),
    safe(api<{ slug: string; name: string }[]>('/catalog/series', { revalidate: 300 }), []),
    getShop(),
  ]);

  const data: NavData = {
    cars: cars.map((c) => ({ slug: c.slug, name: c.name, bases: c.bases })),
    bases: bases.map((b) => ({ slug: b.slug, code: b.code, usage: b.usage })),
    series: series.map((s) => ({ slug: s.slug, name: s.name })),
  };

  return (
    <>
      <SiteHeader data={data} phone={phoneLink(shop.phone)} />
      <BottomNav cars={data.cars} />
    </>
  );
}
