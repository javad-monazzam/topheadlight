'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { latinDigits, setCustomer, shopApi, useCustomer, type Profile } from '@/lib/customer';
import { fa, toman } from '@/lib/api';

interface OrderRow {
  id: number;
  code: string;
  total: number;
  status: string;
  createdAt: string;
}

const STATUS: Record<string, string> = {
  PENDING: 'در انتظار پرداخت',
  RECEIPT: 'بررسی رسید',
  PAID: 'پرداخت‌شده',
  SHIPPED: 'ارسال‌شده',
  CANCELLED: 'لغوشده',
};

const input =
  'min-h-12 w-full rounded-xl border border-white/15 bg-[#090d17] px-4 text-[15px] text-white placeholder:text-slate-500 outline-none transition focus:border-[color:var(--color-accent)] focus:ring-4 focus:ring-red-500/15';

export function AccountView() {
  const customer = useCustomer();
  if (customer === undefined) return <div className="h-64 animate-pulse rounded-[var(--radius-card)] bg-white/5" />;
  return customer ? <Dashboard /> : <Login />;
}

/* ---------- ورود با کد پیامکی ---------- */
function Login() {
  const router = useRouter();
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [testCode, setTestCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function request(e?: React.FormEvent) {
    e?.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const r = await shopApi<{ phone: string; test: boolean; code?: string }>('/auth/otp/request', {
        method: 'POST',
        body: JSON.stringify({ phone: latinDigits(phone) }),
      });
      setPhone(r.phone);
      setTestCode(r.test && r.code ? r.code : null);
      setStep('code');
      setWait(60);
      setTimeout(() => codeRef.current?.focus(), 50);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const r = await shopApi<{ token: string; customer: Profile }>('/auth/otp/verify', {
        method: 'POST',
        body: JSON.stringify({ phone, code: latinDigits(code) }),
      });
      setCustomer({ token: r.token, phone: r.customer.phone });
      const next = new URLSearchParams(location.search).get('next');
      // فقط مسیر داخلی، تا لینک ورود نتواند کاربر را به سایت دیگری بفرستد
      if (next && next.startsWith('/') && !next.startsWith('//')) router.push(next);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="glass-card mx-auto max-w-sm rounded-3xl border border-white/10 bg-[color:var(--color-card)] p-6">
      <h1 className="mb-1 text-[24px] font-bold text-white">ورود با موبایل</h1>
      <p className="mb-6 text-[14px] leading-7 text-[color:var(--color-muted-foreground)]">
        رمز عبور لازم نیست؛ یک کد پیامکی می‌گیرید. اگر تخفیف کاربری داشته باشید، بعد از ورود خودکار روی خریدتان اعمال می‌شود.
      </p>

      {step === 'phone' ? (
        <form onSubmit={request} className="space-y-3">
          <label htmlFor="ph" className="block text-[13.5px] font-medium text-slate-200">
            شماره موبایل
          </label>
          <input
            id="ph"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            dir="ltr"
            required
            autoFocus
            placeholder="09121234567"
            className={`${input} mono text-left`}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          {error && <p role="alert" className="text-[13px] text-red-400">{error}</p>}
          <button disabled={busy} className="min-h-12 w-full rounded-xl bg-[color:var(--color-accent)] font-bold text-white shadow-[0_10px_28px_-8px_rgba(239,35,60,0.7)] disabled:opacity-60">
            {busy ? 'در حال ارسال…' : 'دریافت کد'}
          </button>
        </form>
      ) : (
        <form onSubmit={verify} className="space-y-3">
          <label htmlFor="otp" className="block text-[13.5px] font-medium text-slate-200">
            کد ارسال‌شده به <span className="mono">{phone}</span>
          </label>
          <input
            ref={codeRef}
            id="otp"
            inputMode="numeric"
            autoComplete="one-time-code"
            dir="ltr"
            required
            maxLength={10}
            className={`${input} mono text-center text-[22px] tracking-[0.5em]`}
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          {testCode && (
            <p className="rounded-lg border border-amber-400/25 bg-amber-500/10 p-2.5 text-[12.5px] text-amber-200">
              حالت آزمایشی (سرویس پیامک تنظیم نشده): کد <span className="mono font-bold">{testCode}</span>
            </p>
          )}
          {error && <p role="alert" className="text-[13px] text-red-400">{error}</p>}
          <button disabled={busy} className="min-h-12 w-full rounded-xl bg-[color:var(--color-accent)] font-bold text-white disabled:opacity-60">
            {busy ? 'در حال بررسی…' : 'ورود'}
          </button>
          <div className="flex justify-between text-[13px]">
            <button
              type="button"
              onClick={() => {
                setStep('phone');
                setCode('');
                setError(null);
              }}
              className="min-h-10 text-[color:var(--color-muted-foreground)] hover:text-white hover:underline"
            >
              تغییر شماره
            </button>
            <button
              type="button"
              disabled={wait > 0 || busy}
              onClick={() => request()}
              className="min-h-10 font-medium text-[color:var(--color-accent)] disabled:text-[color:var(--color-muted-foreground)]"
            >
              {wait > 0 ? `ارسال دوباره (${wait.toLocaleString('fa-IR')})` : 'ارسال دوباره'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

/* ---------- حساب ---------- */
function Dashboard() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [orders, setOrders] = useState<OrderRow[] | null>(null);
  const [form, setForm] = useState({ name: '', city: '', postal: '', address: '' });
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    shopApi<Profile>('/auth/me')
      .then((p) => {
        setProfile(p);
        setForm({ name: p.name ?? '', city: p.city ?? '', postal: p.postal ?? '', address: p.address ?? '' });
      })
      .catch(() => {});
    shopApi<OrderRow[]>('/orders/mine')
      .then(setOrders)
      .catch(() => setOrders([]));
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    try {
      const body = Object.fromEntries(
        Object.entries(form)
          .map(([k, v]) => [k, k === 'postal' ? latinDigits(v).replace(/\D/g, '') : v.trim()])
          .filter(([, v]) => v),
      );
      setProfile(await shopApi<Profile>('/auth/me', { method: 'PATCH', body: JSON.stringify(body) }));
      setMsg('ذخیره شد');
    } catch (err) {
      setMsg((err as Error).message);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-[24px] font-bold text-white">حساب من</h1>
          {profile && <p className="mono text-[14px] text-[color:var(--color-muted-foreground)]">{profile.phone}</p>}
        </div>
        <button
          type="button"
          onClick={() => setCustomer(null)}
          className="min-h-10 rounded-lg px-3 text-[13.5px] text-slate-400 transition-colors hover:bg-red-500/15 hover:text-red-300"
        >
          خروج
        </button>
      </div>

      {profile && profile.discountPercent > 0 && (
        <div className="relative overflow-hidden rounded-[var(--radius-card)] border border-emerald-400/30 bg-gradient-to-l from-emerald-500/15 via-emerald-500/5 to-transparent p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[12.5px] font-bold text-emerald-300">امتیاز ویژه حساب کاربری</p>
              <p className="mt-1 text-[17px] font-black text-white">
                تخفیف اختصاصی <span className="mono text-emerald-300">٪{fa(profile.discountPercent)}</span> برای شما فعال است
              </p>
              <p className="mt-1 text-[13px] text-slate-300">
                هنگام مشاهده‌ی سبد خرید و ثبت سفارش، این درصد به‌صورت خودکار از جمع کالاها کسر می‌شود.
              </p>
            </div>
            <span className="mono grid size-14 place-items-center rounded-2xl bg-emerald-500/20 text-[20px] font-black text-emerald-300 ring-1 ring-emerald-400/35">
              %{fa(profile.discountPercent)}
            </span>
          </div>
        </div>
      )}

      <section>
        <h2 className="mb-3 text-[17px] font-bold text-white">سفارش‌های من</h2>
        {!orders ? (
          <div className="h-24 animate-pulse rounded-[var(--radius-card)] bg-white/5" />
        ) : !orders.length ? (
          <p className="glass-card rounded-[var(--radius-card)] border border-dashed border-white/15 bg-[color:var(--color-card)] p-6 text-center text-[14px] text-[color:var(--color-muted-foreground)]">
            هنوز سفارشی ندارید.{' '}
            <Link href="/headlights" className="font-bold text-[color:var(--color-accent)]">
              مشاهده محصولات
            </Link>
          </p>
        ) : (
          <ul className="glass-card divide-y divide-white/[0.06] overflow-hidden rounded-[var(--radius-card)] border border-white/10 bg-[color:var(--color-card)]">
            {orders.map((o) => (
              <li key={o.id}>
                <Link href={`/order/${o.code}`} className="flex min-h-16 items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-white/[0.04]">
                  <span>
                    <span className="mono block font-bold text-white">{o.code}</span>
                    <span className="text-[12.5px] text-[color:var(--color-muted-foreground)]">
                      {new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium' }).format(new Date(o.createdAt))} · {STATUS[o.status] ?? o.status}
                    </span>
                  </span>
                  <span className="mono shrink-0 text-[14px] text-slate-100">{toman(o.total)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <form onSubmit={save} className="glass-card rounded-[var(--radius-card)] border border-white/10 bg-[color:var(--color-card)] p-5">
        <h2 className="mb-1 text-[17px] font-bold text-white">نشانی پیش‌فرض</h2>
        <p className="mb-4 text-[13px] text-[color:var(--color-muted-foreground)]">در خرید بعدی خودکار پر می‌شود.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <input aria-label="نام" placeholder="نام و نام خانوادگی" className={input} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input aria-label="شهر" placeholder="شهر" className={input} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          <input aria-label="کد پستی" placeholder="کد پستی" dir="ltr" inputMode="numeric" className={`${input} mono text-left`} value={form.postal} onChange={(e) => setForm({ ...form, postal: e.target.value })} />
          <textarea aria-label="نشانی" placeholder="نشانی کامل" rows={2} className={`${input} py-3 sm:col-span-2`} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
        </div>
        <div className="mt-4 flex items-center gap-3">
          <button className="min-h-11 rounded-xl bg-[color:var(--color-accent)] px-6 font-bold text-white hover:bg-[color:var(--color-accent-strong)]">ذخیره</button>
          {msg && <span role="status" className="text-[13px] text-emerald-400">{msg}</span>}
        </div>
      </form>
    </div>
  );
}
