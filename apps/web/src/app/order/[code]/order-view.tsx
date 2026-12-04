'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { latinDigits, orderPhone, rememberOrder, shopApi, useCustomer } from '@/lib/customer';
import { fa, toman } from '@/lib/api';
import { whatsappLink, type ShopInfo } from '@/lib/site';

interface Order {
  code: string; status: string; method: 'ZIBAL' | 'ZARINPAL' | 'CARD'; name: string; phone: string; city: string; address: string;
  itemsTotal: number; discountPercent?: number; discountAmount?: number; shipping: number; total: number; refId: string | null; createdAt: string; customerId: number | null;
  items: { id: number; name: string; price: number; qty: number }[];
}

const STATUS: Record<string, { label: string; text: string; tone: string }> = {
  PENDING: { label: 'در انتظار پرداخت', text: 'سفارش ثبت شده و منتظر پرداخت است.', tone: 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-400/25' },
  RECEIPT: { label: 'در حال بررسی رسید', text: 'رسید شما دریافت شده و در حال بررسی است.', tone: 'bg-sky-500/15 text-sky-300 ring-1 ring-sky-400/25' },
  PAID: { label: 'پرداخت شد', text: 'پرداخت تأیید شد. سفارش برای ارسال آماده می‌شود.', tone: 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/25' },
  SHIPPED: { label: 'ارسال شد', text: 'سفارش ارسال شده است.', tone: 'bg-violet-500/15 text-violet-300 ring-1 ring-violet-400/25' },
  CANCELLED: { label: 'لغو شد', text: 'این سفارش لغو شده است.', tone: 'bg-white/10 text-slate-300 ring-1 ring-white/15' },
};

export function OrderView({ code }: { code: string }) {
  const customer = useCustomer();
  const [order, setOrder] = useState<Order | null>(null);
  const [shop, setShop] = useState<ShopInfo | null>(null);
  const [needPhone, setNeedPhone] = useState(false);
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isNew, setIsNew] = useState(false);

  async function load(p?: string) {
    setError(null);
    try {
      const known = p ?? orderPhone(code);
      let o: Order;
      if (known) {
        o = await shopApi<Order>('/orders/track', { method: 'POST', body: JSON.stringify({ code, phone: known }) });
        rememberOrder(code, known);
      } else if (customer) {
        o = await shopApi<Order>(`/orders/${encodeURIComponent(code)}`);
      } else {
        setNeedPhone(true);
        return;
      }
      setOrder(o);
      setNeedPhone(false);
    } catch (e) {
      setError((e as Error).message);
      setNeedPhone(true);
    }
  }

  useEffect(() => {
    if (customer === undefined) return; // هنوز از مرورگر خوانده نشده
    setIsNew(new URLSearchParams(location.search).has('new'));
    load();
    shopApi<ShopInfo>('/shop').then(setShop).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, customer]);

  if (needPhone && !order) {
    return (
      <form
        onSubmit={(e) => { e.preventDefault(); load(latinDigits(phone).replace(/\D/g, '')); }}
        className="glass-card mx-auto max-w-sm rounded-[var(--radius-card)] border border-white/10 bg-[color:var(--color-card)] p-6"
      >
        <h1 className="mb-1 text-[19px] font-bold text-white">سفارش <span className="mono">{code}</span></h1>
        <p className="mb-4 text-[13.5px] text-[color:var(--color-muted-foreground)]">برای دیدن سفارش، شماره موبایلی که با آن خرید کردید را وارد کنید.</p>
        <input type="tel" inputMode="tel" dir="ltr" required placeholder="09121234567" value={phone} onChange={(e) => setPhone(e.target.value)}
          className="mono mb-3 min-h-12 w-full rounded-xl border border-white/15 bg-[#090d17] px-4 text-left text-white outline-none focus:border-[color:var(--color-accent)]" />
        {error && <p role="alert" className="mb-3 text-[13px] text-red-400">{error}</p>}
        <button className="min-h-12 w-full rounded-xl bg-[color:var(--color-accent)] font-bold text-white">نمایش سفارش</button>
      </form>
    );
  }

  if (!order) return <div className="h-80 animate-pulse rounded-[var(--radius-card)] bg-white/5" />;

  const st = STATUS[order.status] ?? STATUS.PENDING;
  const payCard = order.method === 'CARD' && order.status === 'PENDING' && shop?.card;
  const payOnline =
    (order.method === 'ZIBAL' || order.method === 'ZARINPAL') &&
    order.status === 'PENDING' &&
    Boolean(shop?.methods.online || shop?.methods.zibal || shop?.methods.zarinpal);
  const wa = shop?.whatsapp ? whatsappLink(shop.whatsapp, `رسید پرداخت سفارش ${order.code} — مبلغ ${order.total.toLocaleString('fa-IR')} تومان`) : null;

  return (
    <div className="space-y-5">
      {isNew && (
        <div className="rounded-[var(--radius-card)] bg-emerald-600 p-5 text-white">
          <p className="text-[19px] font-bold">سفارش شما ثبت شد</p>
          <p className="mt-1 text-[14px] opacity-90">کد سفارش را نگه دارید: <span className="mono text-[17px] font-bold">{order.code}</span></p>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-[22px] font-bold text-white">سفارش <span className="mono">{order.code}</span></h1>
        <span className={`rounded-full px-3 py-1 text-[13px] font-bold ${st.tone}`}>{st.label}</span>
      </div>
      <p className="text-[14px] text-[color:var(--color-muted-foreground)]">{st.text}</p>

      {payCard && shop?.card && (
        <section className="glass-card rounded-[var(--radius-card)] border-2 border-[color:var(--color-accent)] bg-[color:var(--color-card)] p-5">
          <h2 className="mb-1 text-[17px] font-bold text-white">پرداخت کارت‌به‌کارت</h2>
          <p className="mb-4 text-[13.5px] leading-7 text-slate-200">مبلغ <strong className="mono text-white">{toman(order.total)}</strong> را به این کارت واریز کنید:</p>
          <CardNumber number={shop.card.number} />
          <p className="mt-2 text-[13.5px] text-[color:var(--color-muted-foreground)]">به نام {shop.card.owner}{shop.card.bank && ` — ${shop.card.bank}`}</p>
          <p className="mt-4 text-[13.5px] leading-7 text-slate-300">بعد از واریز، عکس رسید را همراه کد سفارش بفرستید تا سفارش ارسال شود.</p>
          {wa && (
            <a href={wa} target="_blank" rel="noopener" className="mt-3 inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#25d366] px-5 font-bold text-[#062b14]">
              ارسال رسید در واتساپ
            </a>
          )}
        </section>
      )}

      {payOnline && <PayButton code={order.code} />}

      <section className="glass-card rounded-[var(--radius-card)] border border-white/10 bg-[color:var(--color-card)] p-5">
        <h2 className="mb-3 text-[15px] font-bold text-white">اقلام</h2>
        <ul className="space-y-2 text-[14px] text-slate-200">
          {order.items.map((it) => (
            <li key={it.id} className="flex justify-between gap-3">
              <span>{it.name} <span className="mono text-[color:var(--color-muted-foreground)]">×{fa(it.qty)}</span></span>
              <span className="mono shrink-0">{toman(it.price * it.qty)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-3 space-y-1.5 border-t border-white/10 pt-3 text-[14px]">
          <div className="flex justify-between"><dt className="text-[color:var(--color-muted-foreground)]">جمع کالاها</dt><dd className="mono text-slate-200">{toman(order.itemsTotal)}</dd></div>
          {(order.discountAmount ?? 0) > 0 && (
            <div className="flex justify-between text-emerald-300">
              <dt>تخفیف اختصاصی (٪{fa(order.discountPercent ?? 0)})</dt>
              <dd className="mono font-bold">−{toman(order.discountAmount ?? 0)}</dd>
            </div>
          )}
          <div className="flex justify-between"><dt className="text-[color:var(--color-muted-foreground)]">ارسال</dt><dd className="mono text-slate-200">{order.shipping ? toman(order.shipping) : 'رایگان'}</dd></div>
          <div className="flex justify-between border-t border-white/10 pt-2 font-bold text-white"><dt>جمع</dt><dd className="mono">{toman(order.total)}</dd></div>
          {order.refId && order.refId !== 'manual' && <div className="flex justify-between"><dt className="text-[color:var(--color-muted-foreground)]">کد پیگیری بانک</dt><dd className="mono text-slate-200">{order.refId}</dd></div>}
        </dl>
      </section>

      <section className="glass-card rounded-[var(--radius-card)] border border-white/10 bg-[color:var(--color-card)] p-5 text-[14px] leading-7">
        <h2 className="mb-2 text-[15px] font-bold text-white">ارسال به</h2>
        <p className="text-slate-200">{order.name} — <span className="mono">{order.phone}</span></p>
        <p className="text-[color:var(--color-muted-foreground)]">{order.city}، {order.address}</p>
      </section>

      {customer === null && (
        <p className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-[13.5px] leading-7 text-slate-300">
          می‌خواهید همه‌ی سفارش‌هایتان یک جا باشد؟{' '}
          <Link href="/account" className="font-bold text-[color:var(--color-accent)] hover:underline">با همین شماره وارد شوید</Link> — اختیاری است.
        </p>
      )}
    </div>
  );
}

function CardNumber({ number }: { number: string }) {
  const [copied, setCopied] = useState(false);
  const digitsOnly = latinDigits(number).replace(/\D/g, '');
  return (
    <button
      type="button"
      onClick={() => navigator.clipboard?.writeText(digitsOnly).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1800); })}
      className="flex min-h-14 w-full items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#090d17] px-4 text-start text-white"
      aria-label="کپی شماره کارت"
    >
      <span className="mono text-[19px] font-bold tracking-wider" dir="ltr">{digitsOnly.replace(/(\d{4})(?=\d)/g, '$1-')}</span>
      <span className="shrink-0 text-[13px] font-bold text-[color:var(--color-accent)]">{copied ? '✓ کپی شد' : 'کپی'}</span>
    </button>
  );
}

function PayButton({ code }: { code: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <div>
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setErr(null);
          try {
            const r = await shopApi<{ url: string }>('/payment/start', { method: 'POST', body: JSON.stringify({ code, callbackUrl: `${location.origin}/payment/callback` }) });
            location.href = r.url;
          } catch (e) {
            setErr((e as Error).message);
            setBusy(false);
          }
        }}
        className="min-h-12 w-full rounded-xl bg-[color:var(--color-accent)] font-bold text-white disabled:opacity-60"
      >
        {busy ? 'در حال انتقال به درگاه…' : 'پرداخت آنلاین'}
      </button>
      {err && <p role="alert" className="mt-2 text-[13px] text-[color:var(--color-accent)]">{err}</p>}
    </div>
  );
}
