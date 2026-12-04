import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { api, apiSafe, SITE, type Car } from '@/lib/api';
import { ProductCard, SectionHead, Crumbs, Callout } from '@/components/ui';
import { carSeo } from '@/lib/seo';

export const revalidate = 300;
type Props = { params: Promise<{ slug: string }> };

async function getCar(slug: string): Promise<Car | null> {
  try { return await api<Car>(`/catalog/cars/${slug}`, { revalidate: 300 }); }
  catch { return null; }
}

export async function generateStaticParams() {
  const urls = await apiSafe<{ cars: { slug: string }[] }>('/catalog/urls', { cars: [] }, { revalidate: 3600 });
  return urls.cars.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const car = await getCar(slug);
  if (!car) return { title: 'خودرو پیدا نشد' };
  const seo = carSeo({ name: car.name, low: car.low?.code, high: car.high?.code, fog: car.fog?.code, seoTitle: car.seoTitle, seoDesc: car.seoDesc });
  return {
    title: seo.title,
    description: seo.description,
    alternates: { canonical: `${SITE}/headlight/${car.slug}` },
    openGraph: { title: seo.title, description: seo.description, url: `${SITE}/headlight/${car.slug}`, locale: 'fa_IR' },
  };
}

export default async function CarPage({ params }: Props) {
  const { slug } = await params;
  const car = await getCar(slug);
  if (!car) notFound();

  const rows = [
    ['نور پایین', car.low],
    ['نور بالا', car.high],
    ['مه‌شکن جلو', car.fog],
  ] as const;

  const ld = [
    {
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'خانه', item: SITE },
        { '@type': 'ListItem', position: 2, name: 'بر اساس خودرو', item: `${SITE}/headlights` },
        { '@type': 'ListItem', position: 3, name: car.name },
      ],
    },
    {
      '@context': 'https://schema.org', '@type': 'FAQPage',
      mainEntity: [
        { '@type': 'Question', name: `${car.name} چه پایه هدلایتی دارد؟`,
          acceptedAnswer: { '@type': 'Answer', text: `نور پایین ${car.name} پایه ${car.low?.code}، نور بالا پایه ${car.high?.code} و مه‌شکن پایه ${car.fog?.code} است. تیپ‌ها و سال‌های مختلف ممکن است تفاوت داشته باشند، پس قبل از خرید لامپ فعلی را بررسی کنید.` } },
        { '@type': 'Question', name: `آیا می‌توان روی ${car.name} هدلایت LED نصب کرد؟`,
          acceptedAnswer: { '@type': 'Answer', text: car.reflector
            ? 'بله. چراغ این خودرو کاسه‌ای است، پس باید هدلایتی انتخاب شود که آرایش تراشه‌هایش با محل رشته لامپ قبلی یکی باشد تا پرتو پخش نشود.'
            : 'بله. چراغ این خودرو پروژکتوری است و عدسی، پرتو را دوباره جمع می‌کند، پس انتخاب راحت‌تری دارید.' } },
      ],
    },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <div className="mx-auto max-w-[1180px] px-5">
        <Crumbs items={[{ href: '/', label: 'خانه' }, { href: '/headlights', label: 'بر اساس خودرو' }, { label: car.name }]} />
      </div>

      <section className="pb-10">
        <div className="mx-auto max-w-[1180px] px-5">
          <h1 className="mb-3 text-[clamp(28px,5vw,44px)] font-black tracking-tight text-white">هدلایت LED {car.name}</h1>
          <p className="mb-7 max-w-2xl text-[15px] text-[color:var(--color-muted-foreground)]">
            {car.name} برای هر چراغ پایه‌ی متفاوتی دارد. اگر اشتباه بخرید، لامپ داخل سوکت جا نمی‌رود.
          </p>

          <div className="glass-card mb-7 overflow-x-auto rounded-2xl bg-[color:var(--color-card)] ring-1 ring-white/10">
            <table className="w-full min-w-[460px] border-collapse text-[14.5px]">
              <caption className="sr-only">پایه لامپ‌های {car.name}</caption>
              <thead>
                <tr className="bg-white/[0.04]">
                  <th className="border-b border-white/10 p-3.5 text-right text-[13.5px] text-slate-300">موقعیت چراغ</th>
                  <th className="border-b border-white/10 p-3.5 text-right text-[13.5px] text-slate-300">پایه</th>
                  <th className="border-b border-white/10 p-3.5 text-right text-[13.5px] text-slate-300">کاربرد</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(([label, b]) => (
                  <tr key={label}>
                    <td className="border-b border-white/[0.06] p-3.5 text-slate-200">{label}</td>
                    <td className="mono border-b border-white/[0.06] p-3.5 font-bold">
                      {b ? <Link href={`/base/${b.slug}`} className="text-[color:var(--color-accent)] hover:underline">{b.code}</Link> : '—'}
                    </td>
                    <td className="border-b border-white/[0.06] p-3.5 text-[color:var(--color-muted-foreground)]">{b?.usage ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Callout title="قبل از خرید یک بار چک کنید">
            تیپ‌ها و سال‌های ساخت مختلف گاهی چراغ متفاوتی دارند. لامپ فعلی را بیرون بیاورید و
            کد حک‌شده روی پایه‌ی فلزی را ببینید.
          </Callout>

          {car.body && (
            <div className="mt-8 max-w-3xl space-y-4 text-[15.5px] leading-9 text-slate-300">
              {car.body.split(/\n\s*\n/).map((para, i) => <p key={i}>{para}</p>)}
            </div>
          )}
        </div>
      </section>

      <section className="lazy-section border-t border-white/[0.06] bg-[color:var(--color-night-2)] py-16">
        <div className="mx-auto max-w-[1180px] px-5">
          <SectionHead title={`هدلایت‌های سازگار با ${car.name}`} lead="فقط هدلایت‌هایی که پایه‌شان با این خودرو می‌خواند." />
          {car.products.length ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {car.products.map((p, i) => <ProductCard key={p.id} p={p} index={i} />)}
            </div>
          ) : (
            <p className="py-10 text-center text-[color:var(--color-muted-foreground)]">
              فعلاً هدلایت موجودی برای این خودرو نداریم.
            </p>
          )}
        </div>
      </section>
    </>
  );
}
