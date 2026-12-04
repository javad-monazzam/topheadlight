import Link from 'next/link';
import { kelvinHex, fa, type Product } from '@/lib/api';

/* ---------- آیکون لامپ (SVG، نه اموجی) ---------- */
export function BulbIcon({ size = 88 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <path d="M40 10h16v12H40z" fill="#C6CED8" />
      <path d="M46 10h4v12h-4z" fill="#EEF2F6" />
      <rect x="34" y="22" width="28" height="8" rx="2" fill="#8D97A3" />
      <rect x="42" y="30" width="12" height="26" rx="1.5" fill="#E8EEF5" opacity=".3" />
      <rect x="43" y="33" width="10" height="4" rx="1" fill="#fff" />
      <rect x="43" y="40" width="10" height="4" rx="1" fill="#fff" />
      <rect x="43" y="47" width="10" height="4" rx="1" fill="#fff" />
      <rect x="36" y="58" width="24" height="16" rx="3" fill="#A9B3BE" opacity=".9" />
      <circle cx="48" cy="66" r="6" stroke="#5E6A77" strokeWidth="1.6" fill="none" />
      <path d="M48 62v8M44 66h8" stroke="#5E6A77" strokeWidth="1.4" />
      <path d="M40 74h16v9H40z" fill="#7E8994" opacity=".7" />
    </svg>
  );
}

export function Badge({ children, tone = 'muted' }: { children: React.ReactNode; tone?: 'muted' | 'ok' | 'out' }) {
  const cls =
    tone === 'ok'
      ? 'bg-emerald-500/15 text-emerald-300 ring-emerald-400/25'
      : tone === 'out'
        ? 'bg-red-500/15 text-red-300 ring-red-400/25'
        : 'bg-white/[0.06] text-slate-300 ring-white/10';
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ring-1 ring-inset ${cls}`}>
      {tone === 'ok' && <span className="size-1.5 rounded-full bg-current shadow-[0_0_8px_currentColor]" aria-hidden="true" />}
      {children}
    </span>
  );
}

/* ---------- کارت محصول ---------- */
export function ProductCard({ p, index = 0 }: { p: Product; index?: number }) {
  const out = p.stock < 1;
  const isAcc = p.kind === 'ACCESSORY';
  const glow = kelvinHex(p.kelvin);
  const off = p.oldPrice && p.oldPrice > p.price ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;

  return (
    <article
      className="rise glass-card group relative flex flex-col overflow-hidden rounded-[var(--radius-card)] bg-[color:var(--color-card)] ring-1 ring-white/10 transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-lift)] hover:ring-white/25 has-[a:focus-visible]:ring-[3px] has-[a:focus-visible]:ring-[color:var(--color-accent)]"
      style={{ animationDelay: `${Math.min(index, 6) * 35}ms` }}
    >
      <div className="relative m-2 mb-0 grid h-[182px] place-items-center overflow-hidden rounded-[14px] bg-[color:var(--color-night)] ring-1 ring-white/[0.06]">
        {/* پرتو نور با رنگ واقعی دمای رنگ همان محصول */}
        <span
          aria-hidden="true"
          className="absolute inset-0 opacity-75 transition-opacity duration-500 group-hover:opacity-100"
          style={{ background: `radial-gradient(ellipse 65% 65% at 50% 52%, ${glow}4d 0%, transparent 72%)` }}
        />
        <span aria-hidden="true" className="grid-bg absolute inset-0 opacity-70" />

        {p.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={p.image}
            alt={p.imageAlt || p.name}
            width={150}
            height={150}
            loading={index < 4 ? 'eager' : 'lazy'}
            decoding="async"
            className="relative size-[144px] rounded-xl object-cover ring-1 ring-white/10 transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <span
            className="relative transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-3"
            style={{ filter: `drop-shadow(0 0 22px ${glow}66)` }}
          >
            <BulbIcon size={92} />
          </span>
        )}

        <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          {!isAcc && p.kelvin ? (
            <span className="mono inline-flex items-center gap-1.5 rounded-full bg-black/50 px-2.5 py-1 text-[11px] text-white ring-1 ring-white/15 backdrop-blur-md">
              <span className="size-2 rounded-full" style={{ background: glow, boxShadow: `0 0 10px ${glow}` }} aria-hidden="true" />
              {p.kelvin}K
            </span>
          ) : (
            <span />
          )}
          {off > 0 && (
            <span className="rounded-full bg-[color:var(--color-accent)] px-2.5 py-1 text-[11px] font-bold text-white shadow-[0_6px_18px_rgba(239,35,60,0.45)]">
              ٪{fa(off)} تخفیف
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4 pt-3.5">
        <div className="mb-1.5 flex items-center justify-between gap-2 text-[11.5px] text-[color:var(--color-muted-foreground)]">
          <span className="truncate">
            {isAcc ? 'لوازم جانبی' : p.seriesName}
            {p.baseCode && (
              <>
                {' '}
                · <span className="mono font-bold text-slate-200">{p.baseCode}</span>
              </>
            )}
          </span>
          <Badge tone={out ? 'out' : 'ok'}>{out ? 'ناموجود' : 'موجود'}</Badge>
        </div>

        <h3 className="mb-2 text-[15px] leading-7 font-bold text-white">
          {/* لینک کشیده: کل کارت قابل کلیک است */}
          <Link
            href={`/product/${p.slug}`}
            className="transition-colors after:absolute after:inset-0 after:content-[''] group-hover:text-[color:var(--color-accent)] focus-visible:outline-none"
          >
            {p.name}
          </Link>
        </h3>

        {isAcc ? (
          p.note && <p className="mb-3 line-clamp-2 text-[12.5px] leading-6 text-[color:var(--color-muted-foreground)]">{p.note}</p>
        ) : (
          <dl className="mb-3 grid grid-cols-2 gap-1.5 text-[11.5px]">
            <div className="rounded-xl bg-white/[0.04] px-2.5 py-1.5 ring-1 ring-white/[0.06]">
              <dt className="text-[color:var(--color-muted-foreground)]">شدت نور</dt>
              <dd className="mono font-bold text-slate-100">{fa(p.lumen ?? 0)} lm</dd>
            </div>
            <div className="rounded-xl bg-white/[0.04] px-2.5 py-1.5 ring-1 ring-white/[0.06]">
              <dt className="text-[color:var(--color-muted-foreground)]">توان</dt>
              <dd className="mono font-bold text-slate-100">{p.watt}W</dd>
            </div>
          </dl>
        )}

        <div className="mt-auto flex items-end justify-between gap-2 border-t border-dashed border-white/10 pt-3">
          <div className="leading-tight">
            {off > 0 && (
              <span className="mono block text-[12px] text-[color:var(--color-muted-foreground)] line-through">{fa(p.oldPrice!)}</span>
            )}
            <span className="mono text-[16.5px] font-black text-white">{fa(p.price)}</span>
            <span className="mr-1 text-[11.5px] text-[color:var(--color-muted-foreground)]">تومان</span>
          </div>
          <span
            aria-hidden="true"
            className="grid size-10 place-items-center rounded-full bg-white/[0.08] text-white ring-1 ring-white/15 transition-all duration-200 group-hover:bg-[color:var(--color-accent)] group-hover:ring-[color:var(--color-accent)] group-hover:shadow-[0_0_20px_rgba(239,35,60,0.6)]"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5m6-6-6 6 6 6" />
            </svg>
          </span>
        </div>
      </div>
    </article>
  );
}

export function SectionHead({
  title,
  lead,
  id,
  eyebrow,
  action,
}: {
  title: string;
  lead?: string;
  id?: string;
  eyebrow?: string;
  action?: { href: string; label: string };
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && (
          <p className="mb-2 inline-flex items-center gap-2 text-[12.5px] font-bold text-[color:var(--color-accent)]">
            <span className="h-px w-6 bg-current shadow-[0_0_8px_currentColor]" aria-hidden="true" />
            {eyebrow}
          </p>
        )}
        <h2 id={id} className="mb-2 text-[clamp(24px,3.6vw,34px)] leading-tight font-black tracking-tight text-white">
          {title}
        </h2>
        {lead && <p className="max-w-2xl text-[15px] leading-8 text-[color:var(--color-muted-foreground)]">{lead}</p>}
      </div>
      {action && (
        <Link
          href={action.href}
          className="group inline-flex min-h-11 items-center gap-1.5 rounded-full bg-white/[0.04] px-4 text-[14px] font-bold text-slate-200 ring-1 ring-white/15 transition-all hover:bg-[color:var(--color-accent)] hover:text-white hover:ring-[color:var(--color-accent)]"
        >
          {action.label}
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="transition-transform group-hover:-translate-x-0.5"
          >
            <path d="M19 12H5m6-6-6 6 6 6" />
          </svg>
        </Link>
      )}
    </div>
  );
}

export function Crumbs({ items }: { items: { href?: string; label: string }[] }) {
  return (
    <nav aria-label="مسیر صفحه" className="py-4">
      <ol className="no-scrollbar flex items-center gap-1 overflow-x-auto text-[13px] whitespace-nowrap text-[color:var(--color-muted-foreground)]">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-1">
            {it.href ? (
              <Link href={it.href} className="rounded-md px-1.5 py-1 transition-colors hover:bg-white/[0.06] hover:text-white">
                {it.label}
              </Link>
            ) : (
              <span aria-current="page" className="px-1.5 py-1 font-medium text-white">
                {it.label}
              </span>
            )}
            {i < items.length - 1 && (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true" className="opacity-40">
                <path d="m15 6-6 6 6 6" />
              </svg>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function Callout({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="my-6 flex gap-3.5 rounded-2xl border border-amber-400/25 bg-gradient-to-l from-amber-500/10 to-orange-500/[0.03] px-5 py-4 text-[14.5px] leading-7 text-amber-100/90">
      <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-amber-400/15 text-amber-300 ring-1 ring-amber-400/25" aria-hidden="true">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 9v4m0 4h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
        </svg>
      </span>
      <div>
        <strong className="mb-0.5 block text-amber-200">{title}</strong>
        {children}
      </div>
    </div>
  );
}

/** ردیف نشانه‌های اعتماد — در خانه و صفحه‌ی محصول */
export function TrustRow({ dark = true }: { dark?: boolean }) {
  const items = [
    { t: '۱۸ ماه گارانتی', s: 'تعویض بدون سؤال', d: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z' },
    { t: 'ارسال سریع', s: '۲۴ ساعته از تهران', d: 'M3 7h11v9H3zM14 10h4l3 3v3h-7M7.5 19.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM17.5 19.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z' },
    { t: '۷ روز مرجوعی', s: 'اگر نخورد، پس بفرستید', d: 'M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5' },
    { t: 'تطابق پایه', s: 'مشاوره‌ی رایگان پیش از خرید', d: 'M9 12l2 2 4-4m6 2a9 9 0 1 1-18 0 9 9 0 0 1 18 0z' },
  ];
  return (
    <ul className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
      {items.map((it) => (
        <li
          key={it.t}
          className={`flex items-center gap-3 rounded-2xl p-3.5 backdrop-blur-md ${
            dark
              ? 'bg-white/[0.04] ring-1 ring-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
              : 'bg-[color:var(--color-card)] ring-1 ring-white/10 shadow-[var(--shadow-card)]'
          }`}
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[color:var(--color-accent)]/15 text-red-400 ring-1 ring-[color:var(--color-accent)]/25">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={it.d} />
            </svg>
          </span>
          <span className="min-w-0">
            <b className="block text-[13.5px] text-white">{it.t}</b>
            <span className="block text-[11.5px] leading-5 text-[color:var(--color-muted-foreground)]">{it.s}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
