import Link from 'next/link';
import { apiSafe, fa, SITE, type Product, type CarListItem } from '@/lib/api';
import { BulbIcon, ProductCard, SectionHead, TrustRow } from '@/components/ui';
import { KelvinSimulator } from '@/components/kelvin-simulator';
import { CarFinder } from '@/components/car-finder';
import { getShop } from '@/lib/shop';
import { phoneLink, whatsappLink } from '@/lib/site';

export const revalidate = 300;

export const metadata = { alternates: { canonical: `${SITE}/` } };

const arrow = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M19 12H5m6-6-6 6 6 6" />
  </svg>
);

export default async function Home() {
  const [headlights, accessories, cars, shop] = await Promise.all([
    apiSafe<Product[]>('/catalog/products?kind=HEADLIGHT', [], { revalidate: 300 }),
    apiSafe<Product[]>('/catalog/products?kind=ACCESSORY', [], { revalidate: 300 }),
    apiSafe<CarListItem[]>('/catalog/cars', [], { revalidate: 300 }),
    getShop(),
  ]);
  const phone = phoneLink(shop.phone);
  const wa = whatsappLink(shop.whatsapp, 'سلام، برای انتخاب پایه‌ی هدلایت راهنمایی می‌خواهم.');

  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'تاپ هدلایت',
    url: SITE,
    telephone: '۰۲۱-۰۰۰۰۰۰۰۰',
    address: { '@type': 'PostalAddress', addressCountry: 'IR', addressLocality: 'تهران' },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />

      {/* ---------- هیرو: تم تمام‌تاریک خودرویی با نورپردازی لوکس ---------- */}
      <section className="relative isolate overflow-hidden bg-[color:var(--color-night)] pt-14 pb-16 text-white sm:pt-20 sm:pb-22">
        <div aria-hidden="true" className="grid-bg absolute inset-0 -z-10" />
        {/* پرتو هدلایت */}
        <div
          aria-hidden="true"
          className="beam pointer-events-none absolute top-0 left-1/2 -z-10 h-[120%] w-[140%] max-w-[1600px]"
          style={{
            background:
              'conic-gradient(from 180deg at 50% 0%, transparent 155deg, rgba(244,250,255,0.16) 172deg, rgba(244,250,255,0.3) 180deg, rgba(244,250,255,0.16) 188deg, transparent 205deg)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-44 left-1/2 -z-10 h-88 w-[90%] -translate-x-1/2 rounded-full bg-[color:var(--color-accent)] opacity-25 blur-[130px]"
        />

        <div className="mx-auto grid max-w-[1180px] items-center gap-12 px-5 lg:grid-cols-[1.25fr_1fr]">
          <div className="min-w-0">
            <p className="mb-5 inline-flex items-center gap-2 rounded-full bg-white/[0.06] py-1.5 ps-1.5 pe-3.5 text-[12.5px] text-slate-300 ring-1 ring-white/10 backdrop-blur">
              <span className="rounded-full bg-[color:var(--color-accent)] px-2.5 py-0.5 text-[11px] font-bold text-white shadow-[0_0_14px_rgba(239,35,60,0.65)]">
                نسل جدید
              </span>
              کن‌باس · بای‌لد لنزدار · مینی · سه‌حالته
            </p>
            <h1 className="mb-5 text-[clamp(34px,6.2vw,62px)] leading-[1.25] font-black tracking-tight">
              هدلایتی که به <span className="text-glow">خودروی شما</span> می‌خورد،
              <br className="hidden sm:block" /> نه هر هدلایتی
            </h1>
            <p className="mb-8 max-w-xl text-[clamp(15px,2.1vw,17.5px)] leading-9 text-slate-400">
              پایه‌ی هدلایت هر خودرو فرق می‌کند و یک شماره اشتباه یعنی لامپی که داخل سوکت جا نمی‌رود. خودروی خود را انتخاب کنید تا فقط هدلایت‌های سازگار را ببینید.
            </p>

            <div className="mb-9 flex flex-wrap gap-3">
              <Link
                href="#cars"
                className="group inline-flex min-h-13 items-center gap-2 rounded-full bg-[color:var(--color-accent)] px-7 text-[15px] font-bold text-white shadow-[0_12px_42px_-8px_rgba(239,35,60,0.75)] transition-[background-color,transform] duration-200 hover:-translate-y-0.5 hover:bg-[color:var(--color-accent-strong)]"
              >
                انتخاب خودرو
                <span className="transition-transform group-hover:-translate-x-1">{arrow}</span>
              </Link>
              <Link
                href="/headlights"
                className="inline-flex min-h-13 items-center rounded-full bg-white/[0.06] px-7 text-[15px] font-bold text-white ring-1 ring-white/15 backdrop-blur transition-colors hover:bg-white/[0.12]"
              >
                همه هدلایت‌ها
              </Link>
            </div>

            {/* انتخاب سریع خودرو */}
            {cars.length > 0 && (
              <div>
                <p className="mb-2.5 text-[12.5px] text-slate-500">پرجستجوترین‌ها:</p>
                <ul className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
                  {cars.slice(0, 8).map((c) => (
                    <li key={c.slug} className="shrink-0">
                      <Link
                        href={`/headlight/${c.slug}`}
                        className="inline-flex min-h-10 items-center rounded-full bg-white/[0.05] px-4 text-[13.5px] text-slate-200 ring-1 ring-white/10 transition-all hover:bg-white hover:text-[color:var(--color-night)]"
                      >
                        {c.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* نمایه‌ی لامپ روشن */}
          <div aria-hidden="true" className="relative mx-auto hidden aspect-square w-full max-w-[420px] lg:block">
            <div className="flicker-on absolute inset-[12%] rounded-full bg-[radial-gradient(circle,rgba(244,250,255,0.36)_0%,rgba(185,216,255,0.12)_42%,transparent_70%)] blur-xl" />
            <div className="absolute inset-0 rounded-full ring-1 ring-white/10" />
            <div className="absolute inset-[14%] rounded-full ring-1 ring-white/[0.06]" />
            <div className="absolute inset-[28%] rounded-full ring-1 ring-white/[0.04]" />
            <div className="absolute inset-0 grid place-items-center">
              <div className="-rotate-12 drop-shadow-[0_0_45px_rgba(244,250,255,0.48)]">
                <BulbIcon size={210} />
              </div>
            </div>
            <div className="glass-card absolute top-[10%] left-0 rounded-2xl px-4 py-3 ring-1 ring-white/15 backdrop-blur-md">
              <b className="mono block text-[22px] text-white">{fa(headlights.length)}+</b>
              <span className="text-[12px] text-slate-400">مدل هدلایت</span>
            </div>
            <div className="glass-card absolute right-0 bottom-[12%] rounded-2xl px-4 py-3 ring-1 ring-white/15 backdrop-blur-md">
              <b className="mono block text-[22px] text-white">6000K</b>
              <span className="text-[12px] text-slate-400">پرفروش‌ترین دما</span>
            </div>
          </div>
        </div>

        <div className="mx-auto mt-14 max-w-[1180px] px-5">
          <TrustRow dark />
        </div>
      </section>

      {/* ---------- بر اساس خودرو: پرارزش‌ترین صفحات ---------- */}
      <section id="cars" aria-labelledby="cars-title" className="scroll-mt-20 border-t border-white/[0.06] bg-[color:var(--color-background)] py-16">
        <div className="mx-auto max-w-[1180px] px-5">
          <SectionHead
            id="cars-title"
            eyebrow="گام اول"
            title="خودروی شما چیست؟"
            lead="هر خودرو صفحه‌ی اختصاصی خودش را دارد، با پایه‌ی نور بالا، نور پایین و مه‌شکن."
          />
          <CarFinder cars={cars} />
        </div>
      </section>

      {/* ---------- شبیه‌ساز تعاملی دمای رنگ کلوین ---------- */}
      <section aria-labelledby="k-title" className="lazy-section relative isolate overflow-hidden border-t border-white/[0.06] bg-[color:var(--color-night)] py-16 text-white">
        <div aria-hidden="true" className="grid-bg absolute inset-0 -z-10" />
        <div className="mx-auto max-w-[1180px] px-5">
          <p className="mb-2 inline-flex items-center gap-2 text-[12.5px] font-bold text-[color:var(--color-accent)]">
            <span className="h-px w-6 bg-current shadow-[0_0_8px_currentColor]" aria-hidden="true" />
            راهنمای انتخاب تعاملی
          </p>
          <h2 id="k-title" className="mb-2 text-[clamp(24px,3.6vw,34px)] font-black tracking-tight">
            نور را با دمای رنگش مقایسه کنید
          </h2>
          <p className="mb-8 max-w-2xl text-[15px] leading-8 text-slate-400">
            کلوین شدت نور را نشان نمی‌دهد، رنگ پرتو را تعیین می‌کند. روی هر کلوین بزنید تا تفاوت نور در جاده‌ی شب و باران را ببینید.
          </p>
          <KelvinSimulator />
        </div>
      </section>

      {/* ---------- هدلایت‌ها ---------- */}
      <section id="products" aria-labelledby="p-title" className="lazy-section border-t border-white/[0.06] bg-[color:var(--color-background)] py-16">
        <div className="mx-auto max-w-[1180px] px-5">
          <SectionHead
            id="p-title"
            eyebrow="فروشگاه"
            title="هدلایت‌های موجود"
            lead="همه در پایه‌های H1 تا HB4 با گارانتی تعویض."
            action={{ href: '/headlights', label: 'مشاهده همه' }}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {headlights.map((p, i) => (
              <ProductCard key={p.id} p={p} index={i} />
            ))}
          </div>
        </div>
      </section>

      {/* ---------- لوازم جانبی ---------- */}
      <section id="accessories" aria-labelledby="a-title" className="lazy-section border-t border-white/[0.06] bg-[color:var(--color-night-2)] py-16">
        <div className="mx-auto max-w-[1180px] px-5">
          <SectionHead
            id="a-title"
            eyebrow="بعد از نصب"
            title="لوازم جانبی نصب"
            lead="بیشتر مشکلات بعد از نصب — خطای داشبورد، چشمک زدن، نور پخش‌شده — با یکی از این قطعات حل می‌شود."
            action={{ href: '/accessories', label: 'همه لوازم' }}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {accessories.map((p, i) => (
              <ProductCard key={p.id} p={p} index={i} />
            ))}
          </div>
        </div>
      </section>

      {/* ---------- دعوت به مشاوره ---------- */}
      <section className="lazy-section border-t border-white/[0.06] py-16">
        <div className="mx-auto max-w-[1180px] px-5">
          <div className="glass-card relative isolate overflow-hidden rounded-[28px] bg-[color:var(--color-night)] px-6 py-12 text-white ring-1 ring-white/15 sm:px-12">
            <div aria-hidden="true" className="grid-bg absolute inset-0 -z-10" />
            <div aria-hidden="true" className="absolute -top-24 -left-24 -z-10 size-72 rounded-full bg-[color:var(--color-accent)] opacity-30 blur-[90px]" />
            <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
              <div>
                <h2 className="mb-2 text-[clamp(22px,3.2vw,30px)] font-black">مطمئن نیستید کدام پایه را بخرید؟</h2>
                <p className="max-w-lg text-[15px] leading-8 text-slate-400">
                  مدل و سال خودرو را بگویید؛ پیش از خرید، پایه‌ی درست را رایگان تأیید می‌کنیم.
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-3">
                {wa && (
                  <a
                    href={wa}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-13 items-center gap-2 rounded-full bg-[#25d366] px-7 text-[15px] font-bold text-[#062b14] transition-transform hover:-translate-y-0.5"
                  >
                    پیام در واتساپ
                  </a>
                )}
                {phone ? (
                  <a
                    href={`tel:${phone.tel}`}
                    className="inline-flex min-h-13 items-center gap-2 rounded-full bg-white px-7 text-[15px] font-bold text-[color:var(--color-night)] transition-transform hover:-translate-y-0.5"
                  >
                    تماس <span className="mono">{phone.display}</span>
                  </a>
                ) : (
                  <Link
                    href="/headlights"
                    className="inline-flex min-h-13 items-center gap-2 rounded-full bg-white px-7 text-[15px] font-bold text-[color:var(--color-night)] transition-transform hover:-translate-y-0.5"
                  >
                    شروع خرید {arrow}
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
