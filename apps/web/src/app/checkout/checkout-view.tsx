'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { cart, useCart } from '@/lib/cart';
import { lastAddress, latinDigits, rememberOrder, saveAddress, shopApi, useCustomer, type Profile } from '@/lib/customer';
import { fa, toman } from '@/lib/api';
import type { ShopInfo } from '@/lib/site';

interface Priced {
  lines: { productId: number; name: string; qty: number; sum: number }[];
  itemsTotal: number;
  discountPercent: number;
  discountAmount: number;
  shipping: number;
  total: number;
}

const useMounted = () => useSyncExternalStore(() => () => {}, () => true, () => false);

/** +98 / 0098 / ارقام فارسی → 09xxxxxxxxx */
function normPhone(raw: string) {
  let d = latinDigits(raw).replace(/\D/g, '');
  if (d.startsWith('0098')) d = '0' + d.slice(4);
  else if (d.startsWith('98') && d.length === 12) d = '0' + d.slice(2);
  else if (d.length === 10 && d.startsWith('9')) d = '0' + d;
  return d;
}

const input =
  'min-h-12 w-full rounded-xl border border-white/15 bg-[#090d17] px-4 text-[15px] text-white placeholder:text-slate-500 outline-none transition focus:border-[color:var(--color-accent)] focus:ring-4 focus:ring-red-500/15';

export function CheckoutView() {
  const lines = useCart();
  const mounted = useMounted();
  const customer = useCustomer();
  const router = useRouter();

  const [shop, setShop] = useState<ShopInfo | null>(null);
  const [priced, setPriced] = useState<Priced | null>(null);
  const [f, setF] = useState({ name: '', phone: '', city: '', postal: '', address: '', note: '' });
  const [method, setMethod] = useState<'ZIBAL' | 'ZARINPAL' | 'CARD' | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // نشانی قبلی: از حساب (اگر وارد شده) یا از خرید قبلی در همین مرورگر
  useEffect(() => {
    if (!mounted) return;
    const prev = lastAddress();
    setF((x) => ({ ...x, ...Object.fromEntries(Object.entries(prev).filter(([, v]) => v)) }));
    if (customer) {
      shopApi<Profile>('/auth/me')
        .then((p) =>
          setF((x) => ({
            ...x,
            phone: p.phone,
            name: x.name || p.name || '',
            city: x.city || p.city || '',
            postal: x.postal || p.postal || '',
            address: x.address || p.address || '',
          })),
        )
        .catch(() => {});
    }
  }, [mounted, customer]);

  useEffect(() => {
    shopApi<ShopInfo>('/shop')
      .then((s) => {
        setShop(s);
        setMethod(s.methods.zibal ? 'ZIBAL' : s.methods.zarinpal ? 'ZARINPAL' : s.methods.card ? 'CARD' : null);
      })
      .catch(() => setError('اطلاعات فروشگاه دریافت نشد. صفحه را دوباره باز کنید.'));
  }, []);

  const key = lines.map((l) => `${l.productId}:${l.qty}`).join(',');
  useEffect(() => {
    if (!lines.length || customer === undefined) return;
    shopApi<Priced>('/orders/price', {
      method: 'POST',
      body: JSON.stringify({ items: lines.map((l) => ({ productId: l.productId, qty: l.qty })) }),
    })
      .then((p) => {
        setPriced(p);
        setError(null);
      })
      .catch((e) => setError(e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, customer?.token, customer === undefined]);

  const set = (k: keyof typeof f, v: string) => {
    setF((x) => ({ ...x, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: '' }));
  };

  function validate() {
    const e: Record<string, string> = {};
    if (f.name.trim().length < 3) e.name = 'نام و نام خانوادگی را کامل بنویسید';
    if (!/^09\d{9}$/.test(normPhone(f.phone))) e.phone = 'شماره موبایل ۱۱ رقمی، مثل ۰۹۱۲۱۲۳۴۵۶۷';
    if (f.city.trim().length < 2) e.city = 'شهر را بنویسید';
    if (f.address.trim().length < 10) e.address = 'نشانی کامل‌تر بنویسید (خیابان، کوچه، پلاک، واحد)';
    const postal = latinDigits(f.postal).replace(/\D/g, '');
    if (postal && postal.length !== 10) e.postal = 'کد پستی ۱۰ رقم است (اختیاری)';
    setErrors(e);
    const first = Object.keys(e)[0];
    if (first) document.getElementById(`co-${first}`)?.focus();
    return !first;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate() || !method) return;
    setBusy(true);
    setError(null);
    const phone = normPhone(f.phone);
    const data = {
      name: f.name.trim(),
      phone,
      city: f.city.trim(),
      address: f.address.trim(),
      postal: latinDigits(f.postal).replace(/\D/g, '') || undefined,
      note: f.note.trim() || undefined,
    };
    try {
      const order = await shopApi<{ code: string }>('/orders', {
        method: 'POST',
        body: JSON.stringify({ ...data, method, items: lines.map((l) => ({ productId: l.productId, qty: l.qty })) }),
      });
      saveAddress({ name: data.name, phone, city: data.city, postal: data.postal ?? '', address: data.address });
      rememberOrder(order.code, phone);

      if (method === 'ZIBAL' || method === 'ZARINPAL') {
        try {
          const pay = await shopApi<{ url: string }>('/payment/start', {
            method: 'POST',
            body: JSON.stringify({ code: order.code, callbackUrl: `${location.origin}/payment/callback` }),
          });
          location.href = pay.url;
          return;
        } catch {
          // اگر انتقال به درگاه انجام نشد، سفارش ثبت شده؛ سبد خالی شود و صفحه سفارش نمایش داده شود
          cart.clear();
        }
      } else {
        cart.clear();
      }
      router.push(`/order/${order.code}?new=1`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  if (!mounted) return <div className="h-80 animate-pulse rounded-[var(--radius-card)] bg-white/5" />;

  if (!lines.length) {
    return (
      <div className="glass-card rounded-[var(--radius-card)] border border-dashed border-white/15 bg-[color:var(--color-card)] px-6 py-14 text-center">
        <p className="mb-4 text-[17px] font-bold text-white">سبد خرید خالی است</p>
        <Link href="/headlights" className="inline-flex min-h-11 items-center rounded-xl bg-[color:var(--color-accent)] px-5 font-bold text-white">
          مشاهده هدلایت‌ها
        </Link>
      </div>
    );
  }

  const err = (k: string) => errors[k] && <p id={`co-${k}-err`} className="mt-1 text-[12.5px] text-red-400">{errors[k]}</p>;
  const aria = (k: string) => ({ id: `co-${k}`, 'aria-invalid': !!errors[k] || undefined, 'aria-describedby': errors[k] ? `co-${k}-err` : undefined });
  const noMethod = shop && !shop.methods.online && !shop.methods.zibal && !shop.methods.zarinpal && !shop.methods.card;

  return (
    <form onSubmit={submit} noValidate className="grid items-start gap-6 lg:grid-cols-[1fr_340px]">
      <div className="space-y-5">
        {customer === null && (
          <p className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-[13.5px] leading-7 text-slate-300">
            بدون ثبت‌نام هم می‌توانید خرید کنید. اگر{' '}
            <strong className="text-white">تخفیف اختصاصی کاربری</strong> دارید یا می‌خواهید سفارش‌هایتان یک جا بماند،{' '}
            <Link href="/account?next=/checkout" className="font-bold text-[color:var(--color-accent)] hover:underline">
              با شماره موبایل وارد شوید
            </Link>
            .
          </p>
        )}

        {priced && priced.discountAmount > 0 && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-400/25 bg-emerald-500/10 px-4 py-3 text-[13.5px] text-emerald-200">
            <span>تخفیف اختصاصی حساب شما (٪{fa(priced.discountPercent)}) به‌صورت خودکار روی این سفارش اعمال شد.</span>
            <span className="mono shrink-0 font-bold text-emerald-300">−{toman(priced.discountAmount)}</span>
          </div>
        )}

        <fieldset className="glass-card rounded-[var(--radius-card)] border border-white/10 bg-[color:var(--color-card)] p-5">
          <legend className="px-2 text-[16px] font-bold text-white">اطلاعات گیرنده</legend>
          <div className="mt-2 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="co-name" className="mb-1.5 block text-[13.5px] font-medium text-slate-200">نام و نام خانوادگی</label>
              <input {...aria('name')} autoComplete="name" className={input} value={f.name} onChange={(e) => set('name', e.target.value)} />
              {err('name')}
            </div>
            <div>
              <label htmlFor="co-phone" className="mb-1.5 block text-[13.5px] font-medium text-slate-200">موبایل</label>
              <input
                {...aria('phone')}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                dir="ltr"
                placeholder="09121234567"
                readOnly={!!customer}
                className={`${input} mono text-left ${customer ? 'opacity-70' : ''}`}
                value={f.phone}
                onChange={(e) => set('phone', e.target.value)}
              />
              {err('phone')}
              {!errors.phone && <p className="mt-1 text-[12px] text-[color:var(--color-muted-foreground)]">برای هماهنگی ارسال و پیگیری سفارش</p>}
            </div>
            <div>
              <label htmlFor="co-city" className="mb-1.5 block text-[13.5px] font-medium text-slate-200">شهر</label>
              <input {...aria('city')} autoComplete="address-level2" className={input} value={f.city} onChange={(e) => set('city', e.target.value)} />
              {err('city')}
            </div>
            <div>
              <label htmlFor="co-postal" className="mb-1.5 block text-[13.5px] font-medium text-slate-200">
                کد پستی <span className="font-normal text-[color:var(--color-muted-foreground)]">(اختیاری)</span>
              </label>
              <input {...aria('postal')} inputMode="numeric" autoComplete="postal-code" dir="ltr" className={`${input} mono text-left`} value={f.postal} onChange={(e) => set('postal', e.target.value)} />
              {err('postal')}
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="co-address" className="mb-1.5 block text-[13.5px] font-medium text-slate-200">نشانی کامل</label>
              <textarea {...aria('address')} rows={3} autoComplete="street-address" className={`${input} py-3 leading-7`} value={f.address} onChange={(e) => set('address', e.target.value)} />
              {err('address')}
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="co-note" className="mb-1.5 block text-[13.5px] font-medium text-slate-200">
                یادداشت <span className="font-normal text-[color:var(--color-muted-foreground)]">(اختیاری)</span>
              </label>
              <input id="co-note" maxLength={300} className={input} placeholder="مثلاً مدل و سال خودرو، یا زمان مناسب تحویل" value={f.note} onChange={(e) => set('note', e.target.value)} />
            </div>
          </div>
        </fieldset>

        <fieldset className="glass-card rounded-[var(--radius-card)] border border-white/10 bg-[color:var(--color-card)] p-5">
          <legend className="px-2 text-[16px] font-bold text-white">روش پرداخت</legend>
          {!shop ? (
            <div className="mt-2 h-16 animate-pulse rounded-xl bg-white/5" />
          ) : noMethod ? (
            <p className="mt-2 text-[14px] text-red-400">پرداخت آنلاین موقتاً فعال نیست. لطفاً تماس بگیرید.</p>
          ) : (
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {shop.methods.zibal && (
                <MethodOption checked={method === 'ZIBAL'} onChange={() => setMethod('ZIBAL')} title="پرداخت آنلاین (زیبال)" desc="درگاه زیبال، همه‌ی کارت‌های بانکی عضو شتاب" />
              )}
              {!shop.methods.zibal && shop.methods.zarinpal && (
                <MethodOption checked={method === 'ZARINPAL'} onChange={() => setMethod('ZARINPAL')} title="پرداخت آنلاین" desc="درگاه زرین‌پال، همه‌ی کارت‌های بانکی" />
              )}
              {shop.methods.card && (
                <MethodOption checked={method === 'CARD'} onChange={() => setMethod('CARD')} title="کارت‌به‌کارت" desc="شماره کارت بعد از ثبت سفارش نمایش داده می‌شود" />
              )}
            </div>
          )}
        </fieldset>
      </div>

      <aside className="glass-card rounded-[var(--radius-card)] border border-white/15 bg-[color:var(--color-card)] p-5 lg:sticky lg:top-24">
        <h2 className="mb-3 text-[16px] font-bold text-white">خلاصه سفارش</h2>
        <ul className="mb-3 space-y-2 text-[13.5px] text-slate-200">
          {lines.map((l) => (
            <li key={l.productId} className="flex justify-between gap-3">
              <span className="leading-6">
                {l.name} <span className="mono text-[color:var(--color-muted-foreground)]">×{fa(l.qty)}</span>
              </span>
              <span className="mono shrink-0">{toman(priced?.lines.find((x) => x.productId === l.productId)?.sum ?? l.price * l.qty)}</span>
            </li>
          ))}
        </ul>
        <dl className="space-y-2 border-t border-white/10 pt-3 text-[14px]">
          <div className="flex justify-between">
            <dt className="text-[color:var(--color-muted-foreground)]">جمع کالاها</dt>
            <dd className="mono text-slate-200">{priced ? toman(priced.itemsTotal) : '…'}</dd>
          </div>
          {priced && priced.discountAmount > 0 && (
            <div className="flex justify-between text-emerald-300">
              <dt>تخفیف کاربری (٪{fa(priced.discountPercent)})</dt>
              <dd className="mono font-bold">−{toman(priced.discountAmount)}</dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt className="text-[color:var(--color-muted-foreground)]">ارسال</dt>
            <dd className="mono text-slate-200">{priced ? (priced.shipping ? toman(priced.shipping) : 'رایگان') : '…'}</dd>
          </div>
          <div className="flex justify-between border-t border-white/10 pt-2 text-[16px] font-bold text-white">
            <dt>مبلغ قابل پرداخت</dt>
            <dd className="mono">{priced ? toman(priced.total) : '…'}</dd>
          </div>
        </dl>
        {error && <p role="alert" className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-[13px] leading-6 text-red-300">{error}</p>}
        <button
          disabled={busy || !method || !priced}
          className="mt-5 min-h-12 w-full rounded-xl bg-[color:var(--color-accent)] text-[15px] font-bold text-white shadow-[0_10px_28px_-8px_rgba(239,35,60,0.7)] transition hover:bg-[color:var(--color-accent-strong)] disabled:opacity-50"
        >
          {busy ? 'در حال ثبت…' : method === 'ZIBAL' || method === 'ZARINPAL' ? 'ثبت و پرداخت آنلاین' : 'ثبت سفارش'}
        </button>
        <Link
          href="/cart"
          className="mt-2.5 flex min-h-11 w-full items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] text-[13.5px] font-bold text-slate-200 transition-colors hover:bg-white/[0.08] hover:text-white"
        >
          انصراف و بازگشت به سبد خرید
        </Link>
      </aside>
    </form>
  );
}

function MethodOption({ checked, onChange, title, desc }: { checked: boolean; onChange: () => void; title: string; desc: string }) {
  return (
    <label
      className={`flex min-h-16 cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition ${
        checked ? 'border-[color:var(--color-accent)] bg-[color:var(--color-accent)]/10' : 'border-white/10 bg-white/[0.02] hover:bg-white/[0.04]'
      }`}
    >
      <input type="radio" name="method" checked={checked} onChange={onChange} className="mt-1 size-4 accent-[color:var(--color-accent)]" />
      <span>
        <span className="block text-[14.5px] font-bold text-white">{title}</span>
        <span className="block text-[12.5px] text-[color:var(--color-muted-foreground)]">{desc}</span>
      </span>
    </label>
  );
}
