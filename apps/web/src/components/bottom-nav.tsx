'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';
import { cartCount, useCart } from '@/lib/cart';
import { fa } from '@/lib/api';
import type { NavData } from './site-header';

/* ---------- آیکون‌ها ---------- */
const I = {
  car: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 17H3.5a1 1 0 0 1-1-1v-3.2a2 2 0 0 1 .6-1.4L5 9.5l1.6-3.3A2 2 0 0 1 8.4 5h7.2a2 2 0 0 1 1.8 1.2L19 9.5l1.9 1.9a2 2 0 0 1 .6 1.4V16a1 1 0 0 1-1 1H19" />
      <path d="M5 9.5h14M9 17h6" />
      <circle cx="7" cy="17" r="2" />
      <circle cx="17" cy="17" r="2" />
    </svg>
  ),
  tools: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14.7 6.3a4 4 0 0 0 5.2 5.2l-8.6 8.6a2.1 2.1 0 0 1-3-3z" />
      <path d="M14.7 6.3 17 4l3 3-2.3 2.3" />
    </svg>
  ),
  bag: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 8h14l-1.2 11.1a2 2 0 0 1-2 1.9H8.2a2 2 0 0 1-2-1.9z" />
      <path d="M9 10V7a3 3 0 0 1 6 0v3" />
    </svg>
  ),
};

/**
 * نوار شیشه‌ای پایین — فقط موبایل و تبلت.
 * دکمه‌ها در محدوده‌ی شست هستند؛ اکثر بازدید از گوشی است.
 */
export function BottomNav({ cars }: { cars: NavData['cars'] }) {
  const pathname = usePathname();
  const count = cartCount(useCart());
  const [sheet, setSheet] = useState(false);
  const [bump, setBump] = useState(false);
  const prevCount = useRef(count);
  const carBtn = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const sheetId = useId();

  const active = {
    cars: sheet || pathname.startsWith('/headlight/'),
    accessories: pathname.startsWith('/accessories'),
    cart: pathname === '/cart',
  };

  /* پرش کوچک نشان سبد وقتی چیزی اضافه می‌شود */
  useEffect(() => {
    if (count > prevCount.current) {
      setBump(true);
      const t = setTimeout(() => setBump(false), 450);
      prevCount.current = count;
      return () => clearTimeout(t);
    }
    prevCount.current = count;
  }, [count]);

  useEffect(() => setSheet(false), [pathname]);

  useEffect(() => {
    if (!sheet) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    sheetRef.current?.querySelector<HTMLElement>('a')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSheet(false);
        carBtn.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
    };
  }, [sheet]);

  const item = (on: boolean) =>
    `relative flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl text-[11.5px] font-medium transition-colors duration-200 ${
      on ? 'text-white' : 'text-slate-400 active:bg-white/5'
    }`;

  const Glow = ({ on }: { on: boolean }) => (
    <span
      aria-hidden="true"
      className={`absolute inset-x-3 inset-y-1 -z-10 rounded-2xl bg-[color:var(--color-accent)]/20 ring-1 ring-[color:var(--color-accent)]/40 transition-all duration-300 ${
        on ? 'scale-100 opacity-100' : 'scale-75 opacity-0'
      }`}
    />
  );

  return (
    <>
      {/* ---------- برگه‌ی انتخاب خودرو ---------- */}
      <div className={`fixed inset-0 z-50 overflow-hidden lg:hidden ${sheet ? '' : 'pointer-events-none'}`}>
        <div
          aria-hidden="true"
          onClick={() => setSheet(false)}
          className={`absolute inset-0 bg-slate-950/40 backdrop-blur-[2px] transition-opacity duration-300 ${sheet ? 'opacity-100' : 'opacity-0'}`}
        />
        <div
          id={sheetId}
          ref={sheetRef}
          role="dialog"
          aria-modal="true"
          aria-label="انتخاب خودرو"
          inert={!sheet}
          className={`absolute inset-x-0 bottom-0 max-h-[78dvh] overflow-y-auto rounded-t-[28px] border-t border-white/15 bg-[#0b101d]/95 px-4 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-slate-100 shadow-[0_-20px_50px_-20px_rgba(0,0,0,0.8)] backdrop-blur-2xl backdrop-saturate-150 transition-transform duration-300 ease-[cubic-bezier(0.2,0.7,0.3,1)] ${
            sheet ? 'translate-y-0' : 'translate-y-full'
          }`}
        >
          <div aria-hidden="true" className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-white/20" />
          <div className="mb-4 flex items-baseline justify-between px-1">
            <h2 className="text-[17px] font-bold text-white">خودروی شما چیست؟</h2>
            <span className="text-[12px] text-slate-400">فقط هدلایت سازگار نمایش داده می‌شود</span>
          </div>
          <ul className="grid grid-cols-2 gap-2">
            {cars.map((c) => {
              const cur = pathname === `/headlight/${c.slug}`;
              return (
                <li key={c.slug}>
                  <Link
                    href={`/headlight/${c.slug}`}
                    aria-current={cur ? 'page' : undefined}
                    className="flex min-h-[60px] flex-col justify-center rounded-2xl border border-white/10 bg-white/[0.04] px-3.5 py-2 shadow-sm transition-colors active:bg-white/10 aria-[current=page]:border-[color:var(--color-accent)] aria-[current=page]:bg-[color:var(--color-accent)]/15"
                  >
                    <span className="text-[14.5px] font-bold text-white">{c.name}</span>
                    <span className="mono text-[11px] text-slate-400">{c.bases.join(' · ')}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <Link href="/headlights" className="mt-3 flex min-h-12 items-center justify-center rounded-2xl text-[14px] font-bold text-[color:var(--color-accent)]">
            خودروی من در لیست نیست — همه هدلایت‌ها
          </Link>
        </div>
      </div>

      {/* ---------- نوار پایین ---------- */}
      <nav
        aria-label="دسترسی سریع"
        className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40 mx-auto max-w-md lg:hidden"
      >
        <div className="isolate flex items-stretch gap-1 rounded-[26px] border border-white/15 bg-[#0c1220]/80 p-1.5 shadow-[0_16px_45px_-12px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-xl backdrop-saturate-150">
          <button
            ref={carBtn}
            type="button"
            className={item(active.cars)}
            aria-expanded={sheet}
            aria-controls={sheetId}
            onClick={() => setSheet((s) => !s)}
          >
            <Glow on={active.cars} />
            {I.car}
            نوع خودرو
          </button>

          <Link href="/accessories" className={item(active.accessories)} aria-current={active.accessories ? 'page' : undefined}>
            <Glow on={active.accessories} />
            {I.tools}
            لوازم جانبی
          </Link>

          <Link
            href="/cart"
            className={item(active.cart)}
            aria-current={active.cart ? 'page' : undefined}
            aria-label={count ? `سبد خرید، ${fa(count)} کالا` : 'سبد خرید'}
          >
            <Glow on={active.cart} />
            <span className="relative">
              {I.bag}
              {count > 0 && (
                <span
                  className={`absolute -top-1.5 -left-2.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[color:var(--color-accent)] px-1 text-[10.5px] leading-none font-bold text-white ring-2 ring-[#0c1220] transition-transform duration-300 ${
                    bump ? 'scale-125' : 'scale-100'
                  }`}
                >
                  {count > 99 ? '+۹۹' : fa(count)}
                </span>
              )}
            </span>
            سبد خرید
          </Link>
        </div>
      </nav>
    </>
  );
}
