import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { api, apiSafe, SITE, toman, fa, kelvinHex, type Product } from '@/lib/api';
import { BulbIcon, Crumbs, Callout } from '@/components/ui';
import { AddToCart } from '@/components/add-to-cart';
import { productSeo } from '@/lib/seo';

export const revalidate = 300;
type Props = { params: Promise<{ slug: string }> };
type Detail = Product & {
  body: string | null; series: string | null; seriesSlug: string | null;
  seoTitle: string | null; seoDesc: string | null;
  base: string | null; baseSlug: string | null; fits: { slug: string; name: string }[];
};

async function get(slug: string): Promise<Detail | null> {
  try { return await api<Detail>(`/catalog/products/${slug}`, { revalidate: 300 }); }
  catch { return null; }
}

export async function generateStaticParams() {
  const u = await apiSafe<{ products: { slug: string }[] }>('/catalog/urls', { products: [] }, { revalidate: 3600 });
  return u.products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await get(slug);
  if (!p) return { title: 'کالا پیدا نشد' };
  const seo = productSeo(p);
  const images = p.image ? [{ url: `${SITE}${p.image}`, alt: p.imageAlt || p.name }] : undefined;
  return {
    title: seo.title,
    description: seo.description,
    alternates: { canonical: `${SITE}/product/${p.slug}` },
    // کالای غیرفعال/ناموجود ایندکس می‌ماند؛ صفحه‌اش رتبه دارد
    openGraph: { title: seo.title, description: seo.description, url: `${SITE}/product/${p.slug}`, type: 'website', locale: 'fa_IR', images },
    twitter: { card: images ? 'summary_large_image' : 'summary', title: seo.title, description: seo.description, images: images?.map((i) => i.url) },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const p = await get(slug);
  if (!p) notFound();

  const out = p.stock < 1;
  const isAcc = p.kind === 'ACCESSORY';

  const ld = [
    {
      '@context': 'https://schema.org', '@type': 'Product', name: p.name,
      sku: `TH-${p.id}`, description: productSeo(p).description,
      ...(p.image ? { image: [`${SITE}${p.image}`] } : {}),
      brand: { '@type': 'Brand', name: 'تاپ هدلایت' },
      offers: {
        '@type': 'Offer', url: `${SITE}/product/${p.slug}`,
        priceCurrency: 'IRR', price: String(p.price * 10),
        availability: out ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
        itemCondition: 'https://schema.org/NewCondition',
        hasMerchantReturnPolicy: {
          '@type': 'MerchantReturnPolicy', applicableCountry: 'IR',
          returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
          merchantReturnDays: 7,
        },
      },
      ...(isAcc ? {} : {
        additionalProperty: [
          { '@type': 'PropertyValue', name: 'پایه', value: p.base },
          { '@type': 'PropertyValue', name: 'دمای رنگ', value: `${p.kelvin}K` },
          { '@type': 'PropertyValue', name: 'شدت نور', value: `${p.lumen} lm` },
          { '@type': 'PropertyValue', name: 'توان', value: `${p.watt}W` },
        ],
      }),
    },
    {
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'خانه', item: SITE },
        { '@type': 'ListItem', position: 2, name: isAcc ? 'لوازم جانبی' : 'هدلایت LED', item: `${SITE}/${isAcc ? 'accessories' : 'headlights'}` },
        { '@type': 'ListItem', position: 3, name: p.name },
      ],
    },
  ];

  const specs: [string, React.ReactNode][] = isAcc
    ? [['گارانتی', '۱۸ ماه تعویض']]
    : [
        ['پایه', <span className="mono" key="b">{p.base}</span>],
        ['سری', p.series],
        ['دمای رنگ', <span className="mono" key="k">{p.kelvin}K</span>],
        ['شدت نور', <span className="mono" key="l">{fa(p.lumen ?? 0)} lm</span>],
        ['توان', <span className="mono" key="w">{p.watt}W</span>],
        ['گارانتی', '۱۸ ماه تعویض'],
      ];

  const glow = kelvinHex(p.kelvin);
  const off = p.oldPrice && p.oldPrice > p.price ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <div className="mx-auto max-w-[1180px] px-5">
        <Crumbs items={[
          { href: '/', label: 'خانه' },
          { href: isAcc ? '/accessories' : '/headlights', label: isAcc ? 'لوازم جانبی' : 'هدلایت LED' },
          ...(p.baseSlug ? [{ href: `/base/${p.baseSlug}`, label: `پایه ${p.base}` }] : []),
          { label: p.name },
        ]} />
      </div>

      <div className="mx-auto max-w-[1180px] px-5 pb-12">
        <div className="grid items-start gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-12">
          {/* ---------- نمایش کالا ---------- */}
          <div className="lg:sticky lg:top-24">
            <div className="relative isolate grid aspect-square max-h-[520px] w-full place-items-center overflow-hidden rounded-[28px] bg-[color:var(--color-night)]">
              <div aria-hidden="true" className="grid-bg absolute inset-0 -z-10" />
              <div
                aria-hidden="true"
                className="absolute inset-0 -z-10"
                style={{ background: `radial-gradient(ellipse 55% 55% at 50% 50%, ${glow}66 0%, transparent 70%)` }}
              />
              <div aria-hidden="true" className="absolute inset-[18%] -z-10 rounded-full ring-1 ring-white/[0.07]" />
              <div aria-hidden="true" className="absolute inset-[30%] -z-10 rounded-full ring-1 ring-white/[0.05]" />
              {p.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.image} alt={p.imageAlt || p.name} width={420} height={420} fetchPriority="high" decoding="async" className="size-[78%] rounded-2xl object-cover" />
              ) : (
                <div className="-rotate-6" style={{ filter: `drop-shadow(0 0 40px ${glow}88)` }}>
                  <BulbIcon size={220} />
                </div>
              )}
              {!isAcc && p.kelvin && (
                <span className="mono absolute top-4 right-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-[12.5px] text-white ring-1 ring-white/15 backdrop-blur">
                  <span className="size-2.5 rounded-full" style={{ background: glow, boxShadow: `0 0 10px ${glow}` }} aria-hidden="true" />
                  {p.kelvin}K
                </span>
              )}
              {off > 0 && (
                <span className="absolute top-4 left-4 rounded-full bg-[color:var(--color-accent)] px-3 py-1.5 text-[12.5px] font-bold text-white">
                  ٪{fa(off)} تخفیف
                </span>
              )}
            </div>
          </div>

          {/* ---------- اطلاعات و خرید ---------- */}
          <div>
            <div className="mb-3 flex flex-wrap items-center gap-2 text-[12.5px]">
              <span className="rounded-full bg-white/[0.06] px-3 py-1 text-slate-300 ring-1 ring-white/10">
                {isAcc ? 'لوازم جانبی' : p.series}
              </span>
              {p.base && p.baseSlug && (
                <Link href={`/base/${p.baseSlug}`} className="mono rounded-full bg-white px-3 py-1 font-bold text-[color:var(--color-night)]">
                  {p.base}
                </Link>
              )}
            </div>
            <h1 className="mb-3 text-[clamp(24px,3.4vw,34px)] leading-[1.5] font-black tracking-tight text-white">{p.name}</h1>
            <p className="mb-6 inline-flex items-center gap-2 text-[13.5px]">
              <span className={`size-2 rounded-full ${out ? 'bg-[color:var(--color-accent)]' : 'animate-pulse bg-[color:var(--color-ok)]'}`} aria-hidden="true" />
              <span className={out ? 'text-red-400' : 'text-[color:var(--color-ok)]'}>
                {out ? 'فعلاً ناموجود' : `موجود در انبار (${fa(p.stock)} عدد)`}
              </span>
            </p>

            {!isAcc && (
              <dl className="mb-6 grid grid-cols-3 gap-2.5">
                {[
                  ['شدت نور', fa(p.lumen ?? 0), 'lm'],
                  ['توان', String(p.watt), 'W'],
                  ['دمای رنگ', String(p.kelvin), 'K'],
                ].map(([k, v, u]) => (
                  <div key={k} className="glass-card rounded-2xl bg-[color:var(--color-card)] p-3.5 text-center ring-1 ring-white/10">
                    <dt className="mb-1 text-[11.5px] text-[color:var(--color-muted-foreground)]">{k}</dt>
                    <dd className="mono text-[18px] font-black text-white">
                      {v}
                      <span className="mr-0.5 text-[12px] font-medium text-[color:var(--color-muted-foreground)]">{u}</span>
                    </dd>
                  </div>
                ))}
              </dl>
            )}

            <div className="glass-card mb-8 rounded-3xl bg-[color:var(--color-card)] p-5 ring-1 ring-white/15 sm:p-6">
              <div className="mb-4 flex items-end justify-between gap-3">
                <div>
                  {off > 0 && (
                    <span className="mono block text-[14px] text-[color:var(--color-muted-foreground)] line-through">{toman(p.oldPrice!)}</span>
                  )}
                  <span className="mono text-[30px] leading-tight font-black text-white">{fa(p.price)}</span>
                  <span className="mr-1.5 text-[14px] text-[color:var(--color-muted-foreground)]">تومان</span>
                </div>
                {off > 0 && (
                  <span className="shrink-0 rounded-full bg-red-500/15 px-3 py-1 text-[12px] font-bold whitespace-nowrap text-red-300 ring-1 ring-red-400/25">
                    {fa(p.oldPrice! - p.price)} تومان سود
                  </span>
                )}
              </div>
              <AddToCart p={{ id: p.id, slug: p.slug, name: p.name, price: p.price, stock: p.stock }} />
              <ul className="mt-3 grid grid-cols-3 gap-2 border-t border-dashed border-white/10 pt-4 text-center text-[11.5px] text-[color:var(--color-muted-foreground)]">
                <li><b className="block text-[13px] text-white">۱۸ ماه</b>گارانتی تعویض</li>
                <li><b className="block text-[13px] text-white">۲ تا ۴ روز</b>ارسال</li>
                <li><b className="block text-[13px] text-white">۷ روز</b>مهلت مرجوعی</li>
              </ul>
            </div>

            <h2 className="mb-3 text-[19px] font-black text-white">مشخصات فنی</h2>
            <dl className="overflow-hidden rounded-2xl bg-[color:var(--color-card)] text-[14.5px] ring-1 ring-white/10">
              {specs.map(([k, v]) => (
                <div key={k} className="flex items-center justify-between gap-4 px-4 py-3 odd:bg-white/[0.03]">
                  <dt className="text-[color:var(--color-muted-foreground)]">{k}</dt>
                  <dd className="font-bold text-white">{v}</dd>
                </div>
              ))}
            </dl>

            {p.fits.length > 0 && (
              <>
                <h2 className="mt-8 mb-3 text-[19px] font-black text-white">خودروهای سازگار</h2>
                <ul className="flex flex-wrap gap-2">
                  {p.fits.map((c) => (
                    <li key={c.slug}>
                      <Link href={`/headlight/${c.slug}`} className="inline-flex min-h-11 items-center rounded-full bg-white/[0.05] px-4 text-[13.5px] text-slate-200 ring-1 ring-white/10 transition-colors hover:bg-[color:var(--color-accent)] hover:text-white hover:ring-[color:var(--color-accent)]">
                        {c.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>

        {p.body && (
          <section className="mt-16 max-w-3xl">
            <h2 className="mb-4 text-[26px] font-black text-white">درباره این کالا</h2>
            <div className="space-y-4 text-[15.5px] leading-9 text-slate-300">
              {p.body.split(/\n\s*\n/).map((t, i) => <p key={i}>{t}</p>)}
            </div>
          </section>
        )}

        {!isAcc && (
          <div className="mt-10 max-w-3xl">
            <Callout title="هنگام نصب، شیشه‌ی لامپ را با دست لخت نگیرید">
              چربی انگشت باعث داغ شدن نقطه‌ای می‌شود. از دستمال یا دستکش استفاده کنید.
            </Callout>
          </div>
        )}
      </div>
    </>
  );
}
