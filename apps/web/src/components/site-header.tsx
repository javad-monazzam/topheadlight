'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { cartCount, useCart } from '@/lib/cart';
import { fa } from '@/lib/api';

export interface NavData {
  cars: { slug: string; name: string; bases: string[] }[];
  bases: { slug: string; code: string; usage: string | null }[];
  series: { slug: string; name: string }[];
}

type MenuKey = 'headlights' | 'cars';

/* ---------- آیکون‌ها (SVG خطی، هم‌وزن) ---------- */
const Icon = {
  chevron: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m6 9 6 6 6-6" />
    </svg>
  ),
  phone: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" />
    </svg>
  ),
  menu: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M4 7h16M4 12h16M10 17h10" />
    </svg>
  ),
  close: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  ),
  arrow: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M19 12H5m6-6-6 6 6 6" />
    </svg>
  ),
};

function Logo() {
  return (
    <Link href="/" className="group flex min-h-11 shrink-0 items-center gap-2.5" aria-label="تاپ هدلایت، صفحه اصلی">
      <span className="relative grid place-items-center">
        {/* هاله‌ی نور پشت لوگو */}
        <span className="absolute inset-0 rounded-full bg-[color:var(--color-accent)] opacity-0 blur-md transition-opacity duration-300 group-hover:opacity-40" aria-hidden="true" />
        <svg width="32" height="32" viewBox="0 0 34 34" fill="none" aria-hidden="true" className="relative">
          <path d="M17 3a14 14 0 0 1 0 28z" fill="#DC2626" />
          <path d="M17 3a14 14 0 0 0 0 28z" fill="#475569" />
          <circle cx="17" cy="17" r="5.5" fill="#0F172A" />
        </svg>
      </span>
      <span className="text-[21px] font-bold tracking-tight text-white">
        تاپ <em className="not-italic text-[color:var(--color-accent)]">هدلایت</em>
      </span>
    </Link>
  );
}

/* ---------- هدر ---------- */
export function SiteHeader({ data, phone }: { data: NavData; phone: { tel: string; display: string } | null }) {
  const pathname = usePathname();
  const count = cartCount(useCart());
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState<MenuKey | null>(null);
  const [drawer, setDrawer] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const navRef = useRef<HTMLDivElement>(null);
  const burgerRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const ids = { hl: useId(), cars: useId(), drawer: useId() };

  const active = {
    headlights: /^\/(headlights|series|base)(\/|$)/.test(pathname),
    cars: pathname.startsWith('/headlight/'),
    accessories: pathname.startsWith('/accessories'),
  };

  /* سایه و فشرده شدن هنگام اسکرول */
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  /* با تغییر صفحه همه‌چیز بسته شود */
  useEffect(() => {
    setMenu(null);
    setDrawer(false);
  }, [pathname]);

  /* Esc و کلیک بیرون */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (drawer) {
        setDrawer(false);
        burgerRef.current?.focus();
      }
      setMenu(null);
    };
    const onDown = (e: PointerEvent) => {
      if (menu && navRef.current && !navRef.current.contains(e.target as Node)) setMenu(null);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [menu, drawer]);

  /* کشوی موبایل: قفل اسکرول و فوکوس اولین لینک */
  useEffect(() => {
    if (!drawer) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    drawerRef.current?.querySelector<HTMLElement>('a, button')?.focus();
    return () => {
      document.body.style.overflow = prev;
    };
  }, [drawer]);

  /* باز شدن با hover روی دسکتاپ، با کمی تأخیر در بستن تا منو از زیر موس فرار نکند */
  const hoverOpen = useCallback((k: MenuKey) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setMenu(k);
  }, []);
  const hoverClose = useCallback(() => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setMenu(null), 160);
  }, []);

  const topLink = (isActive: boolean, open = false) =>
    `relative inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3.5 text-[14.5px] font-medium transition-colors duration-200 ${
      isActive || open ? 'text-white' : 'text-slate-300 hover:text-white'
    } ${open ? 'bg-white/[0.08]' : 'hover:bg-white/[0.06]'}`;

  const ActiveBar = ({ show }: { show: boolean }) => (
    <span
      aria-hidden="true"
      className={`absolute inset-x-3.5 -bottom-px h-0.5 rounded-full bg-[color:var(--color-accent)] shadow-[0_0_10px_var(--color-accent)] transition-opacity duration-200 ${
        show ? 'opacity-100' : 'opacity-0'
      }`}
    />
  );

  return (
    <>
      <header
        className={`sticky top-0 z-40 border-b transition-[background-color,box-shadow,border-color] duration-300 ${
          scrolled
            ? 'border-white/[0.06] bg-[#070b14]/80 shadow-[0_8px_30px_-12px_rgba(0,0,0,0.6)] backdrop-blur-xl backdrop-saturate-150'
            : 'border-white/[0.04] bg-[color:var(--color-night)]'
        }`}
      >
        {/* خط نور بالای هدر */}
        <div aria-hidden="true" className="h-0.5 bg-gradient-to-l from-transparent via-[color:var(--color-accent)] to-transparent opacity-70" />

        <div
          ref={navRef}
          className={`relative mx-auto flex max-w-[1180px] items-center gap-6 px-4 transition-[height] duration-300 sm:px-5 ${
            scrolled ? 'h-14' : 'h-[66px]'
          }`}
        >
          <Logo />

          {/* ---------- منوی دسکتاپ ---------- */}
          <nav aria-label="منوی اصلی" className="hidden h-full items-center gap-1 lg:flex">
            <div className="relative flex h-full items-center" onPointerEnter={(e) => e.pointerType === 'mouse' && hoverOpen('headlights')} onPointerLeave={(e) => e.pointerType === 'mouse' && hoverClose()}>
              <button
                type="button"
                className={topLink(active.headlights, menu === 'headlights')}
                aria-expanded={menu === 'headlights'}
                aria-controls={ids.hl}
                onClick={() => setMenu(menu === 'headlights' ? null : 'headlights')}
              >
                هدلایت‌ها
                <span className={`transition-transform duration-200 ${menu === 'headlights' ? 'rotate-180' : ''}`}>{Icon.chevron}</span>
                <ActiveBar show={active.headlights} />
              </button>
            </div>

            <div className="relative flex h-full items-center" onPointerEnter={(e) => e.pointerType === 'mouse' && hoverOpen('cars')} onPointerLeave={(e) => e.pointerType === 'mouse' && hoverClose()}>
              <button
                type="button"
                className={topLink(active.cars, menu === 'cars')}
                aria-expanded={menu === 'cars'}
                aria-controls={ids.cars}
                onClick={() => setMenu(menu === 'cars' ? null : 'cars')}
              >
                بر اساس خودرو
                <span className={`transition-transform duration-200 ${menu === 'cars' ? 'rotate-180' : ''}`}>{Icon.chevron}</span>
                <ActiveBar show={active.cars} />
              </button>
            </div>

            <Link href="/accessories" className={topLink(active.accessories)} aria-current={active.accessories ? 'page' : undefined}>
              لوازم جانبی
              <ActiveBar show={active.accessories} />
            </Link>
          </nav>

          {/* ---------- اکشن‌ها ---------- */}
          <div className="ms-auto flex items-center gap-2">
            {phone && <a
              href={`tel:${phone!.tel}`}
              className="hidden min-h-11 items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] ps-3 pe-4 text-[14px] text-slate-200 transition-colors duration-200 hover:border-[color:var(--color-accent)]/60 hover:bg-[color:var(--color-accent)]/10 hover:text-white sm:inline-flex"
            >
              <span className="text-[color:var(--color-accent)]">{Icon.phone}</span>
              <span className="mono">{phone!.display}</span>
            </a>}
            {phone && <a
              href={`tel:${phone!.tel}`}
              aria-label={`تماس: ${phone!.display}`}
              className="grid size-11 place-items-center rounded-full text-slate-200 transition-colors hover:bg-white/[0.08] sm:hidden"
            >
              {Icon.phone}
            </a>}
            <Link
              href="/account"
              aria-label="حساب کاربری"
              aria-current={pathname === '/account' ? 'page' : undefined}
              className="hidden size-11 place-items-center rounded-full text-slate-200 transition-colors hover:bg-white/[0.08] hover:text-white lg:grid"
            >
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21a8 8 0 0 1 16 0" />
              </svg>
            </Link>
            <Link
              href="/cart"
              aria-label={count ? `سبد خرید، ${fa(count)} کالا` : 'سبد خرید'}
              aria-current={pathname === '/cart' ? 'page' : undefined}
              className="relative hidden size-11 place-items-center rounded-full text-slate-200 transition-colors hover:bg-white/[0.08] hover:text-white aria-[current=page]:text-white lg:grid"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 8h14l-1.2 11.1a2 2 0 0 1-2 1.9H8.2a2 2 0 0 1-2-1.9z" />
                <path d="M9 10V7a3 3 0 0 1 6 0v3" />
              </svg>
              {count > 0 && (
                <span className="absolute top-0.5 left-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[color:var(--color-accent)] px-1 text-[10.5px] leading-none font-bold text-white ring-2 ring-[color:var(--color-primary)]">
                  {count > 99 ? '+۹۹' : fa(count)}
                </span>
              )}
            </Link>
            <button
              ref={burgerRef}
              type="button"
              className="grid size-11 place-items-center rounded-full text-white transition-colors hover:bg-white/[0.08] lg:hidden"
              aria-label="باز کردن منو"
              aria-expanded={drawer}
              aria-controls={ids.drawer}
              onClick={() => setDrawer(true)}
            >
              {Icon.menu}
            </button>
          </div>

          {/* ---------- پنل‌های بازشو ---------- */}
          <Panel id={ids.hl} open={menu === 'headlights'} onEnter={() => hoverOpen('headlights')} onLeave={hoverClose}>
            <div className="grid gap-8 p-6 md:grid-cols-[1fr_1.2fr_0.9fr]">
              <div>
                <PanelTitle>سری محصول</PanelTitle>
                <ul className="space-y-0.5">
                  {data.series.map((s) => (
                    <li key={s.slug}>
                      <PanelLink href={`/series/${s.slug}`} current={pathname === `/series/${s.slug}`}>{s.name}</PanelLink>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <PanelTitle>پایه لامپ</PanelTitle>
                <ul className="grid grid-cols-2 gap-1.5">
                  {data.bases.map((b) => (
                    <li key={b.slug}>
                      <Link
                        href={`/base/${b.slug}`}
                        aria-current={pathname === `/base/${b.slug}` ? 'page' : undefined}
                        className="flex min-h-11 flex-col justify-center rounded-xl border border-white/10 bg-white/[0.03] px-3 py-1.5 transition-colors duration-150 hover:border-[color:var(--color-accent)] hover:bg-[color:var(--color-accent)]/10 aria-[current=page]:border-[color:var(--color-accent)]"
                      >
                        <span className="mono text-[14px] font-bold text-white">{b.code}</span>
                        {b.usage && <span className="truncate text-[11.5px] text-slate-400">{b.usage}</span>}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                href="/headlights"
                className="group relative flex flex-col justify-end overflow-hidden rounded-2xl bg-[color:var(--color-night)] p-5 text-white ring-1 ring-white/10"
              >
                <span
                  aria-hidden="true"
                  className="absolute -top-10 left-1/2 size-48 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,#f4faff55_0%,transparent_65%)] transition-transform duration-500 group-hover:scale-125"
                />
                <span className="relative mb-1 text-[16px] font-bold">همه هدلایت‌ها</span>
                <span className="relative mb-4 text-[12.5px] leading-6 text-slate-300">مقایسه‌ی همه‌ی مدل‌ها، از کن‌باس تا بای‌لد لنزدار</span>
                <span className="relative inline-flex items-center gap-1.5 text-[13px] font-bold text-[color:var(--color-accent)]">
                  مشاهده {Icon.arrow}
                </span>
              </Link>
            </div>
          </Panel>

          <Panel id={ids.cars} open={menu === 'cars'} onEnter={() => hoverOpen('cars')} onLeave={hoverClose}>
            <div className="p-6">
              <div className="mb-3 flex items-baseline justify-between">
                <PanelTitle>هدلایت مخصوص خودروی شما</PanelTitle>
                <Link href="/#cars" className="text-[13px] font-medium text-[color:var(--color-accent)] hover:underline">
                  راهنمای انتخاب
                </Link>
              </div>
              <ul className="grid grid-cols-2 gap-1.5 md:grid-cols-4">
                {data.cars.map((c) => (
                  <li key={c.slug}>
                    <Link
                      href={`/headlight/${c.slug}`}
                      aria-current={pathname === `/headlight/${c.slug}` ? 'page' : undefined}
                      className="flex min-h-11 items-center justify-between gap-2 rounded-xl px-3 py-2 transition-colors duration-150 hover:bg-white/[0.06] aria-[current=page]:bg-white/[0.08]"
                    >
                      <span className="text-[14px] font-medium text-slate-100">{c.name}</span>
                      <span className="mono shrink-0 text-[11px] text-slate-400">{c.bases.join(' · ')}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </Panel>
        </div>
      </header>

      {/* ---------- کشوی موبایل ---------- */}
      {/* ظرف هم‌اندازه‌ی صفحه: کشوی بسته بیرون از دید می‌ماند و صفحه را عریض نمی‌کند */}
      <div className={`fixed inset-0 z-50 overflow-hidden lg:hidden ${drawer ? '' : 'pointer-events-none'}`}>
      <div
        className={`absolute inset-0 bg-slate-950/60 backdrop-blur-sm transition-opacity duration-300 ${
          drawer ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={() => setDrawer(false)}
        aria-hidden="true"
      />
      <div
        id={ids.drawer}
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="منو"
        inert={!drawer}
        className={`absolute inset-y-0 right-0 flex w-[min(86vw,360px)] flex-col border-l border-white/10 bg-[#0b101d] text-slate-100 shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.2,0.7,0.3,1)] ${
          drawer ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between bg-[color:var(--color-night)] px-4">
          <Logo />
          <button
            type="button"
            className="grid size-11 place-items-center rounded-full text-white hover:bg-white/10"
            aria-label="بستن منو"
            onClick={() => {
              setDrawer(false);
              burgerRef.current?.focus();
            }}
          >
            {Icon.close}
          </button>
        </div>

        <nav aria-label="منوی موبایل" className="flex-1 overflow-y-auto px-3 py-4">
          <DrawerLink href="/headlights" current={pathname === '/headlights'}>همه هدلایت‌ها</DrawerLink>
          <DrawerLink href="/accessories" current={active.accessories}>لوازم جانبی</DrawerLink>
          <DrawerLink href="/account" current={pathname === '/account'}>حساب کاربری</DrawerLink>
          <DrawerLink href="/track" current={pathname === '/track'}>پیگیری سفارش</DrawerLink>

          <DrawerGroup title="بر اساس خودرو" defaultOpen={active.cars}>
            <ul className="grid grid-cols-2 gap-1.5 pb-2">
              {data.cars.map((c) => (
                <li key={c.slug}>
                  <Link
                    href={`/headlight/${c.slug}`}
                    aria-current={pathname === `/headlight/${c.slug}` ? 'page' : undefined}
                    className="flex min-h-11 items-center rounded-lg bg-white/[0.04] px-3 text-[14px] text-slate-200 ring-1 ring-white/[0.06] aria-[current=page]:bg-[color:var(--color-accent)]/15 aria-[current=page]:text-red-300 aria-[current=page]:ring-[color:var(--color-accent)]/40"
                  >
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </DrawerGroup>

          <DrawerGroup title="سری محصول" defaultOpen={pathname.startsWith('/series/')}>
            {data.series.map((s) => (
              <DrawerLink key={s.slug} href={`/series/${s.slug}`} current={pathname === `/series/${s.slug}`} sub>
                {s.name}
              </DrawerLink>
            ))}
          </DrawerGroup>

          <DrawerGroup title="پایه لامپ" defaultOpen={pathname.startsWith('/base/')}>
            <ul className="flex flex-wrap gap-1.5 pb-2">
              {data.bases.map((b) => (
                <li key={b.slug}>
                  <Link
                    href={`/base/${b.slug}`}
                    aria-current={pathname === `/base/${b.slug}` ? 'page' : undefined}
                    className="mono inline-flex min-h-11 min-w-14 items-center justify-center rounded-lg border border-white/15 px-3 text-[14px] font-bold text-slate-200 aria-[current=page]:border-[color:var(--color-accent)] aria-[current=page]:text-[color:var(--color-accent)]"
                  >
                    {b.code}
                  </Link>
                </li>
              ))}
            </ul>
          </DrawerGroup>
        </nav>

        {phone && <div className="border-t border-[color:var(--color-border)] p-4">
          <a
            href={`tel:${phone!.tel}`}
            className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-[color:var(--color-accent)] font-bold text-white shadow-lg shadow-red-900/20 transition-colors hover:bg-[color:var(--color-accent-strong)]"
          >
            {Icon.phone}
            تماس و مشاوره <span className="mono">{phone!.display}</span>
          </a>
        </div>}
      </div>
      </div>
    </>
  );
}

/* ---------- اجزای کوچک ---------- */

function Panel({
  id,
  open,
  onEnter,
  onLeave,
  children,
}: {
  id: string;
  open: boolean;
  onEnter: () => void;
  onLeave: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      id={id}
      inert={!open}
      onPointerEnter={(e) => e.pointerType === 'mouse' && onEnter()}
      onPointerLeave={(e) => e.pointerType === 'mouse' && onLeave()}
      className={`absolute inset-x-4 top-full hidden pt-2 transition-[opacity,transform] duration-200 sm:inset-x-5 lg:block ${
        open ? 'translate-y-0 opacity-100' : 'pointer-events-none -translate-y-1.5 opacity-0'
      }`}
    >
      <div className="overflow-hidden rounded-3xl border border-white/15 bg-[#0c1220]/95 text-slate-100 shadow-[0_30px_80px_-24px_rgba(0,0,0,0.85)] backdrop-blur-xl">
        {children}
      </div>
    </div>
  );
}

function PanelTitle({ children }: { children: React.ReactNode }) {
  return <p className="mb-3 text-[12px] font-bold tracking-wide text-slate-400">{children}</p>;
}

function PanelLink({ href, current, children }: { href: string; current: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={current ? 'page' : undefined}
      className="group flex min-h-11 items-center justify-between rounded-xl px-3 text-[14.5px] text-slate-200 transition-colors duration-150 hover:bg-white/[0.06] hover:text-white aria-[current=page]:font-bold aria-[current=page]:text-[color:var(--color-accent)]"
    >
      {children}
      <span className="-translate-x-1 text-[color:var(--color-accent)] opacity-0 transition-all duration-150 group-hover:translate-x-0 group-hover:opacity-100">
        {Icon.arrow}
      </span>
    </Link>
  );
}

function DrawerLink({ href, current, sub, children }: { href: string; current: boolean; sub?: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={current ? 'page' : undefined}
      className={`flex min-h-12 items-center rounded-lg px-3 transition-colors hover:bg-white/[0.06] aria-[current=page]:bg-[color:var(--color-accent)]/15 aria-[current=page]:text-red-300 ${
        sub ? 'text-[14.5px] text-slate-300' : 'text-[16px] font-bold text-white'
      }`}
    >
      {children}
    </Link>
  );
}

function DrawerGroup({ title, defaultOpen, children }: { title: string; defaultOpen?: boolean; children: React.ReactNode }) {
  return (
    <details open={defaultOpen} className="group border-t border-[color:var(--color-border)] first-of-type:mt-2">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between rounded-lg px-3 text-[16px] font-bold [&::-webkit-details-marker]:hidden">
        {title}
        <span className="text-[color:var(--color-muted-foreground)] transition-transform duration-200 group-open:rotate-180">{Icon.chevron}</span>
      </summary>
      <div className="px-1">{children}</div>
    </details>
  );
}
