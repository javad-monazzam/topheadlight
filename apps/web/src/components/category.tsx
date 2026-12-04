import Link from 'next/link';
import { apiSafe, SITE, type Product } from '@/lib/api';
import { ProductCard, SectionHead, Crumbs } from '@/components/ui';

interface Props {
  title: string;
  intro?: string | null;
  products: Product[];
  crumb: string;
  cars?: { slug: string; name: string }[];
  canonical: string;
}

export async function CategoryView({ title, intro, products, crumb, cars }: Props) {
  const [bases, series] = await Promise.all([
    apiSafe<{ slug: string; code: string }[]>('/catalog/bases', [], { revalidate: 3600 }),
    apiSafe<{ slug: string; name: string }[]>('/catalog/series', [], { revalidate: 3600 }),
  ]);

  const ld = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: title,
    numberOfItems: products.length,
    itemListElement: products.map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: p.name,
      url: `${SITE}/product/${p.slug}`,
    })),
  };

  const pill =
    'inline-flex min-h-11 shrink-0 items-center rounded-full bg-white/[0.05] px-4 text-[13.5px] whitespace-nowrap text-slate-200 ring-1 ring-white/10 transition-all hover:bg-[color:var(--color-accent)] hover:text-white hover:ring-[color:var(--color-accent)]';

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <div className="mx-auto max-w-[1180px] px-5">
        <Crumbs items={[{ href: '/', label: 'خانه' }, { href: '/headlights', label: 'هدلایت LED' }, { label: crumb }]} />
      </div>

      <section className="pb-14">
        <div className="mx-auto max-w-[1180px] px-5">
          <h1 className="mb-2 text-[clamp(26px,4.6vw,42px)] font-black tracking-tight text-white">{title}</h1>
          {intro && <p className="mb-7 max-w-2xl text-[15px] leading-8 text-[color:var(--color-muted-foreground)]">{intro}</p>}

          <nav aria-label="فیلتر دسته" className="no-scrollbar -mx-5 mb-8 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
            <Link href="/headlights" className={pill}>
              همه
            </Link>
            {bases.map((b) => (
              <Link key={b.slug} href={`/base/${b.slug}`} className={pill}>
                پایه <span className="mono mr-1">{b.code}</span>
              </Link>
            ))}
            {series.map((s) => (
              <Link key={s.slug} href={`/series/${s.slug}`} className={pill}>
                {s.name}
              </Link>
            ))}
          </nav>

          {products.length ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {products.map((p, i) => (
                <ProductCard key={p.id} p={p} index={i} />
              ))}
            </div>
          ) : (
            <p className="py-12 text-center text-[color:var(--color-muted-foreground)]">فعلاً کالایی در این دسته موجود نیست.</p>
          )}

          {cars && cars.length > 0 && (
            <div className="mt-14">
              <SectionHead title={`کدام خودروها ${crumb} دارند؟`} />
              <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {cars.map((c) => (
                  <li key={c.slug}>
                    <Link
                      href={`/headlight/${c.slug}`}
                      className="glass-card block min-h-11 rounded-2xl bg-[color:var(--color-card)] p-4 font-bold text-white ring-1 ring-white/10 transition-[transform,box-shadow,border-color] hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)] hover:ring-[color:var(--color-accent)]/50"
                    >
                      {c.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
