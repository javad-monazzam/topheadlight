'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { adminApi, setSession, useSession } from '@/lib/admin';

const TABS = [
  { href: '/admin', label: 'سفارش‌ها' },
  { href: '/admin/products', label: 'محصولات' },
  { href: '/admin/cars', label: 'خودروها' },
  { href: '/admin/customers', label: 'مشتریان و تخفیف' },
  { href: '/admin/settings', label: 'تنظیمات' },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const session = useSession();
  const pathname = usePathname();

  // اعتبار توکن ذخیره‌شده را یک بار بسنج (اگر منقضی شده، adminApi نشست را پاک می‌کند)
  useEffect(() => {
    if (session) adminApi('/me').catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.token]);

  if (session === undefined) return <div className="min-h-dvh bg-[color:var(--color-background)]" />;
  if (!session) return <Login />;

  return (
    <div className="min-h-dvh bg-[color:var(--color-background)] text-[color:var(--color-foreground)]">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#070a12]/85 backdrop-blur-xl">
        <div className="h-0.5 bg-gradient-to-l from-transparent via-[color:var(--color-accent)] to-transparent opacity-70" aria-hidden="true" />
        <div className="mx-auto flex h-14 max-w-[1240px] items-center gap-4 px-4">
          <Link href="/admin" className="flex shrink-0 items-center gap-2.5 font-bold text-white">
            <span className="grid size-8 place-items-center rounded-lg bg-[color:var(--color-accent)] text-[13px] font-black text-white shadow-[0_0_16px_rgba(225,29,46,0.45)]">ت</span>
            <span className="hidden sm:inline">پنل مدیریت</span>
          </Link>
          <nav aria-label="بخش‌های پنل" className="no-scrollbar flex flex-1 gap-1 overflow-x-auto">
            {TABS.map((t) => {
              const on = t.href === '/admin' ? pathname === '/admin' : pathname.startsWith(t.href);
              return (
                <Link
                  key={t.href}
                  href={t.href}
                  aria-current={on ? 'page' : undefined}
                  className="inline-flex min-h-10 shrink-0 items-center rounded-lg px-3 text-[14px] font-medium text-slate-300 transition-colors hover:bg-white/[0.06] hover:text-white aria-[current=page]:bg-[color:var(--color-accent)] aria-[current=page]:text-white aria-[current=page]:shadow-[0_6px_20px_-6px_rgba(225,29,46,0.7)]"
                >
                  {t.label}
                </Link>
              );
            })}
          </nav>
          <Link href="/" target="_blank" className="hidden text-[13px] text-slate-400 transition-colors hover:text-white md:inline">
            مشاهده سایت ↗
          </Link>
          <button
            type="button"
            onClick={() => setSession(null)}
            className="min-h-10 shrink-0 rounded-lg px-3 text-[13px] text-slate-300 transition-colors hover:bg-red-500/15 hover:text-red-300"
            title={`خروج ${session.username}`}
          >
            خروج
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-[1240px] px-4 py-6">{children}</main>
    </div>
  );
}

function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const r = await adminApi<{ token: string; username: string }>('/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });
      setSession(r);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const input =
    'min-h-12 w-full rounded-xl border border-white/15 bg-[#090d17] px-4 text-[15px] text-white outline-none transition focus:border-[color:var(--color-accent)] focus:ring-4 focus:ring-red-500/15';

  return (
    <div className="grid min-h-dvh place-items-center bg-[#05070e] bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,#ef233c2e,transparent)] px-4 text-white">
      <form onSubmit={submit} className="w-full max-w-sm rounded-3xl border border-white/10 bg-[#0e1422]/90 p-7 shadow-2xl backdrop-blur-xl">
        <h1 className="mb-1 text-[22px] font-bold">ورود مدیر</h1>
        <p className="mb-6 text-[13.5px] text-slate-400">تاپ هدلایت — پنل مدیریت</p>
        <label className="mb-1.5 block text-[13px] font-medium text-slate-200" htmlFor="u">نام کاربری</label>
        <input id="u" className={`${input} mb-4`} dir="ltr" autoComplete="username" autoFocus required value={username} onChange={(e) => setUsername(e.target.value)} />
        <label className="mb-1.5 block text-[13px] font-medium text-slate-200" htmlFor="p">رمز عبور</label>
        <input id="p" type="password" className={`${input} mb-5`} dir="ltr" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && <p role="alert" className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-[13px] text-red-300">{error}</p>}
        <button disabled={busy} className="min-h-12 w-full rounded-xl bg-[color:var(--color-accent)] font-bold text-white shadow-[0_10px_30px_-8px_rgba(225,29,46,0.7)] transition hover:bg-[color:var(--color-accent-strong)] disabled:opacity-60">
          {busy ? 'در حال ورود…' : 'ورود'}
        </button>
        <Link href="/" className="mt-4 block text-center text-[13px] text-slate-400 hover:text-white">بازگشت به سایت</Link>
      </form>
    </div>
  );
}
