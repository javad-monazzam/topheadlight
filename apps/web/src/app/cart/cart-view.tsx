'use client';

import Link from 'next/link';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { cart, useCart } from '@/lib/cart';
import { useCustomer } from '@/lib/customer';
import { fa, toman } from '@/lib/api';
import { BulbIcon } from '@/components/ui';

interface Priced {
  lines: { productId: number; name: string; price: number; qty: number; sum: number }[];
  itemsTotal: number;
  discountPercent: number;
  discountAmount: number;
  shipping: number;
  total: number;
}

/** false روی سرور، true بعد از hydrate — تا سبدِ خالیِ سرور با «سبد خالی است» اشتباه نشود */
const useMounted = () => useSyncExternalStore(() => () => {}, () => true, () => false);

export function CartView() {
  const lines = useCart();
  const mounted = useMounted();
  const customer = useCustomer();
  const [priced, setPriced] = useState<Priced | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  // قیمت، تخفیف کاربری و هزینه‌ی ارسال همیشه از سرور
  const key = lines.map((l) => `${l.productId}:${l.qty}`).join(',');
  useEffect(() => {
    if (!lines.length) {
      setPriced(null);
      setError(null);
      return;
    }
    if (customer === undefined) return;
    const ctrl = new AbortController();
    setLoading(true);
    fetch('/api/orders/price', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(customer ? { Authorization: `Bearer ${customer.token}` } : {}),
      },
      body: JSON.stringify({ items: lines.map((l) => ({ productId: l.productId, qty: l.qty })) }),
      signal: ctrl.signal,
    })
      .then(async (r) => {
        const j = await r.json().catch(() => null);
        if (!r.ok) {
          const msg = j && (Array.isArray(j.message) ? j.message[0] : j.message);
          throw new Error(msg ?? `ارتباط با سرور قیمت‌گذاری برقرار نشد (کد ${r.status})`);
        }
        setPriced(j);
        setError(null);
      })
      .catch((e) => {
        if (e.name !== 'AbortError') {
          setPriced(null);
          setError(e.message);
        }
      })
      .finally(() => !ctrl.signal.aborted && setLoading(false));
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, customer?.token, customer === undefined, retryKey]);

  if (!mounted) return <div className="h-40 animate-pulse rounded-[var(--radius-card)] bg-white/5" />;

  if (!lines.length) {
    return (
      <div className="glass-card rounded-[var(--radius-card)] border border-dashed border-white/15 bg-[color:var(--color-card)] px-6 py-14 text-center">
        <p className="mb-2 text-[18px] font-bold text-white">سبد خرید شما خالی است</p>
        <p className="mb-6 text-[14px] text-[color:var(--color-muted-foreground)]">از صفحه‌ی خودروی‌تان شروع کنید تا فقط هدلایت سازگار را ببینید.</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Link href="/#cars" className="inline-flex min-h-11 items-center rounded-xl bg-[color:var(--color-accent)] px-5 font-bold text-white hover:bg-[color:var(--color-accent-strong)]">
            انتخاب خودرو
          </Link>
          <Link href="/headlights" className="inline-flex min-h-11 items-center rounded-xl border border-white/15 bg-white/[0.04] px-5 font-bold text-white hover:border-[color:var(--color-accent)]">
            همه هدلایت‌ها
          </Link>
        </div>
      </div>
    );
  }

  const serverPrice = (id: number) => priced?.lines.find((l) => l.productId === id);

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-3">
        {customer === null && (
          <p className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-[13.5px] leading-7 text-slate-300">
            اگر تخفیف کاربری دارید،{' '}
            <Link href="/account?next=/cart" className="font-bold text-[color:var(--color-accent)] hover:underline">
              با شماره موبایل وارد شوید
            </Link>{' '}
            تا خودکار روی سبد اعمال شود.
          </p>
        )}

        <ul className="space-y-3">
          {lines.map((l) => {
            const sp = serverPrice(l.productId);
            return (
              <li key={l.productId} className="glass-card flex gap-4 rounded-[var(--radius-card)] border border-white/10 bg-[color:var(--color-card)] p-3.5">
                <Link href={`/product/${l.slug}`} className="grid size-20 shrink-0 place-items-center rounded-xl bg-[color:var(--color-night)] ring-1 ring-white/10" tabIndex={-1} aria-hidden="true">
                  <BulbIcon size={52} />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <Link href={`/product/${l.slug}`} className="mb-1 text-[14.5px] leading-7 font-bold text-white hover:text-[color:var(--color-accent)]">
                    {l.name}
                  </Link>
                  <span className="mono text-[13px] text-[color:var(--color-muted-foreground)]">{toman(sp?.price ?? l.price)}</span>
                  <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                    <div className="flex items-center rounded-xl border border-white/15 bg-[color:var(--color-night)]" role="group" aria-label={`تعداد ${l.name}`}>
                      <button type="button" className="grid size-10 place-items-center text-[20px] text-white disabled:opacity-30" disabled={l.qty >= l.max} onClick={() => cart.setQty(l.productId, l.qty + 1)} aria-label="یکی بیشتر">+</button>
                      <span className="mono w-8 text-center text-[15px] font-bold text-white" aria-live="polite">{fa(l.qty)}</span>
                      <button type="button" className="grid size-10 place-items-center text-[20px] text-white disabled:opacity-30" disabled={l.qty <= 1} onClick={() => cart.setQty(l.productId, l.qty - 1)} aria-label="یکی کمتر">−</button>
                    </div>
                    <button type="button" onClick={() => cart.remove(l.productId)} className="min-h-10 rounded-lg px-3 text-[13px] text-slate-400 transition-colors hover:bg-red-500/15 hover:text-red-300">
                      حذف
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <aside className="glass-card rounded-[var(--radius-card)] border border-white/15 bg-[color:var(--color-card)] p-5 lg:sticky lg:top-24">
        {error ? (
          <div role="alert" className="space-y-3 rounded-xl border border-red-500/30 bg-red-500/10 p-3.5 text-[13.5px] leading-7 text-red-300">
            <p>{error}</p>
            <button
              type="button"
              onClick={() => setRetryKey((k) => k + 1)}
              className="min-h-9 rounded-lg bg-white/10 px-3 text-[12.5px] font-bold text-white transition-colors hover:bg-white/20"
            >
              تلاش مجدد
            </button>
          </div>
        ) : (
          <dl className={`space-y-2.5 text-[14px] transition-opacity ${loading ? 'opacity-50' : ''}`}>
            <div className="flex justify-between">
              <dt className="text-[color:var(--color-muted-foreground)]">جمع کالاها</dt>
              <dd className="mono text-slate-100">{priced ? toman(priced.itemsTotal) : '…'}</dd>
            </div>
            {priced && priced.discountAmount > 0 && (
              <div className="flex justify-between rounded-xl bg-emerald-500/10 px-2.5 py-1.5 text-emerald-300 ring-1 ring-emerald-400/20">
                <dt>تخفیف اختصاصی (٪{fa(priced.discountPercent)})</dt>
                <dd className="mono font-bold">−{toman(priced.discountAmount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-[color:var(--color-muted-foreground)]">هزینه ارسال</dt>
              <dd className="mono text-slate-100">{priced ? (priced.shipping ? toman(priced.shipping) : 'رایگان') : '…'}</dd>
            </div>
            <div className="flex justify-between border-t border-white/10 pt-3 text-[16px] font-bold text-white">
              <dt>مبلغ قابل پرداخت</dt>
              <dd className="mono">{priced ? toman(priced.total) : '…'}</dd>
            </div>
          </dl>
        )}
        <Link
          href="/checkout"
          aria-disabled={!!error || undefined}
          className={`mt-5 flex min-h-12 items-center justify-center rounded-xl bg-[color:var(--color-accent)] font-bold text-white shadow-[0_10px_28px_-8px_rgba(239,35,60,0.7)] hover:bg-[color:var(--color-accent-strong)] ${error ? 'pointer-events-none opacity-50' : ''}`}
        >
          ادامه و ثبت سفارش
        </Link>
        <p className="mt-2.5 text-center text-[12px] text-[color:var(--color-muted-foreground)]">
          {priced && priced.discountAmount > 0 ? 'تخفیف اختصاصی شما در مرحله پرداخت نیز محاسبه می‌شود' : 'خرید سریع، با یا بدون ثبت‌نام'}
        </p>
      </aside>
    </div>
  );
}
