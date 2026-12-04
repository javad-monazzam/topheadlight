import type { Metadata } from 'next';
import Link from 'next/link';
import { api, toman } from '@/lib/api';
import { ClearCartOnSuccess, RememberOrder } from './remember';

export const metadata: Metadata = { title: 'نتیجه پرداخت', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

interface Result { ok: boolean; message?: string; alreadyVerified?: boolean; order: { code: string; phone: string; total: number; refId: string | null } }

/** بازگشت از درگاه (زیبال یا زرین‌پال) — تأیید سمت سرور انجام می‌شود، نه در مرورگر */
export default async function PaymentCallback({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const trackId = sp.trackId ?? '';
  const success = sp.success ?? '';
  const zibalStatus = sp.status ?? '';
  const authority = sp.Authority ?? '';
  const status = sp.Status ?? '';

  let r: Result | null = null;
  let error: string | null = null;
  if (!trackId && !authority) error = 'اطلاعات تراکنش ناقص است.';
  else {
    try {
      const qs = trackId
        ? `trackId=${encodeURIComponent(trackId)}&success=${encodeURIComponent(success)}&status=${encodeURIComponent(zibalStatus)}`
        : `Authority=${encodeURIComponent(authority)}&Status=${encodeURIComponent(status)}`;
      r = await api<Result>(`/payment/verify?${qs}`);
    } catch {
      error = 'تأیید پرداخت انجام نشد. اگر مبلغی کسر شده، تا ۷۲ ساعت به حسابتان برمی‌گردد یا با ما تماس بگیرید.';
    }
  }

  return (
    <div className="mx-auto max-w-[560px] px-5 py-12 text-center">
      {r?.ok ? (
        <>
          <div className="mx-auto mb-4 grid size-16 place-items-center rounded-full bg-emerald-500/15 text-[30px] text-emerald-400 ring-1 ring-emerald-400/30">✓</div>
          <h1 className="mb-2 text-[24px] font-bold text-white">پرداخت موفق بود</h1>
          <p className="mb-1 text-[15px] text-slate-200">سفارش <span className="mono font-bold">{r.order.code}</span> به مبلغ <span className="mono">{toman(r.order.total)}</span></p>
          {r.order.refId && <p className="mb-6 text-[13.5px] text-[color:var(--color-muted-foreground)]">کد پیگیری بانک: <span className="mono">{r.order.refId}</span></p>}
          <RememberOrder code={r.order.code} phone={r.order.phone} />
          <ClearCartOnSuccess />
          <Link href={`/order/${r.order.code}`} className="inline-flex min-h-12 items-center rounded-xl bg-[color:var(--color-accent)] px-6 font-bold text-white">مشاهده سفارش</Link>
        </>
      ) : (
        <>
          <div className="mx-auto mb-4 grid size-16 place-items-center rounded-full bg-red-500/15 text-[30px] text-red-400 ring-1 ring-red-400/30">!</div>
          <h1 className="mb-2 text-[24px] font-bold text-white">پرداخت انجام نشد</h1>
          <p className="mb-6 text-[14.5px] leading-7 text-[color:var(--color-muted-foreground)]">{r?.message ?? error}</p>
          {r?.order && <RememberOrder code={r.order.code} phone={r.order.phone} />}
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/cart" className="inline-flex min-h-12 items-center rounded-xl bg-[color:var(--color-accent)] px-6 font-bold text-white hover:bg-[color:var(--color-accent-strong)]">
              بازگشت به سبد خرید
            </Link>
            {r?.order && (
              <Link href={`/order/${r.order.code}`} className="inline-flex min-h-12 items-center rounded-xl border border-white/15 bg-white/[0.04] px-6 font-bold text-white hover:bg-white/[0.08]">
                جزئیات سفارش و تلاش مجدد
              </Link>
            )}
          </div>
        </>
      )}
    </div>
  );
}
