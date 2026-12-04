import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { preload } from 'react-dom';
import { SITE } from '@/lib/api';
import { phoneLink, whatsappLink } from '@/lib/site';
import { getShop } from '@/lib/shop';
import { Header } from '@/components/header';
import { HideOnAdmin } from '@/components/hide-on-admin';
import './globals.css';

function parseEnamad(raw: string): { meta?: string; id?: string; code?: string } {
  const s = raw.trim();
  if (!s) return {};
  const seal = s.match(/trustseal\.enamad\.ir\/\?([^'"\s>]+)/i);
  if (seal) {
    const p = new URLSearchParams(seal[1].replace(/&amp;/gi, '&'));
    const id = p.get('id') ?? undefined;
    const code = p.get('Code') ?? p.get('code') ?? undefined;
    if (id && code) return { id, code };
  }
  const meta = s.match(/content\s*=\s*["']([^"']+)["']/i);
  return { meta: (meta ? meta[1] : s).trim() };
}

export async function generateMetadata(): Promise<Metadata> {
  const shop = await getShop();
  const enamad = parseEnamad(shop.enamad);
  return {
    metadataBase: new URL(SITE),
    title: {
      default: 'خرید هدلایت LED خودرو | کن‌باس، بای‌لد، مینی — تاپ هدلایت',
      template: '%s | تاپ هدلایت',
    },
    description:
      'فروش تخصصی هدلایت LED خودرو در پایه‌های H1، H4، H7، H11، HB3 و HB4. سری کن‌باس، بای‌لد لنزدار، مینی بدون فن و سه‌حالته.',
    openGraph: { type: 'website', locale: 'fa_IR', siteName: 'تاپ هدلایت' },
    robots: { index: true, follow: true },
    ...(enamad.meta ? { other: { enamad: enamad.meta } } : {}),
  };
}

// viewport-fit=cover تا نوار پایین از ناحیه‌ی امن آیفون (env(safe-area-inset-bottom)) آگاه باشد
export const viewport: Viewport = {
  viewportFit: 'cover',
  themeColor: '#070b14',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // سرعت: فونت‌های بالای صفحه همراه HTML درخواست شوند، نه بعد از CSS
  preload('/fonts/Vazirmatn-Regular.woff2', { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' });
  preload('/fonts/Vazirmatn-Bold.woff2', { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' });

  const shop = await getShop();
  const enamad = parseEnamad(shop.enamad);
  const phone = phoneLink(shop.phone);
  const wa = whatsappLink(shop.whatsapp);
  const link = 'text-slate-400 transition-colors hover:text-white';

  return (
    <html lang="fa" dir="rtl">
      {/* فاصله‌ی پایین در موبایل تا نوار شناور روی محتوا نیفتد */}
      <body className="pb-[calc(6rem+env(safe-area-inset-bottom))] lg:pb-0">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 focus:rounded focus:bg-white focus:p-3 focus:text-slate-950">
          پرش به محتوای اصلی
        </a>

        <HideOnAdmin>
          <Header />
        </HideOnAdmin>

        <main id="main">{children}</main>

        <HideOnAdmin>
          <footer className="relative isolate mt-16 overflow-hidden border-t border-white/[0.06] bg-[color:var(--color-night)] pt-14 pb-8 text-[14px] text-slate-400">
            <div aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-gradient-to-l from-transparent via-[color:var(--color-accent)] to-transparent opacity-60" />
            <div aria-hidden="true" className="absolute -top-32 left-1/2 -z-10 h-64 w-[70%] -translate-x-1/2 rounded-full bg-[color:var(--color-accent)] opacity-10 blur-[100px]" />
            <div className="mx-auto max-w-[1180px] px-5">
              <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
                <div>
                  <p className="mb-3 text-[20px] font-black text-white">
                    تاپ <span className="text-[color:var(--color-accent)]">هدلایت</span>
                  </p>
                  <p className="max-w-xs text-[13.5px] leading-8">
                    فروشگاه تخصصی هدلایت LED خودرو. کن‌باس، بای‌لد لنزدار، مینی و سه‌حالته،
                    با تطابق دقیق پایه برای خودروهای داخلی.
                  </p>
                </div>
                <div>
                  <h2 className="mb-4 text-[14px] font-bold text-white">فروشگاه</h2>
                  <ul className="space-y-2.5">
                    <li><Link href="/headlights" className={link}>همه هدلایت‌ها</Link></li>
                    <li><Link href="/accessories" className={link}>لوازم جانبی</Link></li>
                    <li><Link href="/#cars" className={link}>انتخاب بر اساس خودرو</Link></li>
                  </ul>
                </div>
                <div>
                  <h2 className="mb-4 text-[14px] font-bold text-white">خدمات مشتری</h2>
                  <ul className="space-y-2.5">
                    <li><Link href="/track" className={link}>پیگیری سفارش</Link></li>
                    <li><Link href="/account" className={link}>حساب کاربری</Link></li>
                    <li><Link href="/cart" className={link}>سبد خرید</Link></li>
                  </ul>
                </div>
                <div>
                  <h2 className="mb-4 text-[14px] font-bold text-white">تماس با ما</h2>
                  <div className="flex flex-col items-start gap-2.5">
                    {phone && (
                      <a href={`tel:${phone.tel}`} className="mono inline-flex min-h-10 items-center rounded-full bg-white/[0.05] px-4 text-white ring-1 ring-white/10 transition-colors hover:bg-white/[0.1]">
                        {phone.display}
                      </a>
                    )}
                    {wa && (
                      <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center rounded-full bg-[#25d366]/10 px-4 text-[#4ade80] ring-1 ring-[#25d366]/25 transition-colors hover:bg-[#25d366]/20">
                        واتساپ
                      </a>
                    )}
                    {shop.address && <p className="text-[13px] leading-7">{shop.address}</p>}
                    {enamad.id && enamad.code && (
                      <a
                        referrerPolicy="origin"
                        target="_blank"
                        rel="noopener noreferrer"
                        href={`https://trustseal.enamad.ir/?id=${encodeURIComponent(enamad.id)}&Code=${encodeURIComponent(enamad.code)}`}
                        className="mt-1 inline-block rounded-2xl bg-white p-2 ring-1 ring-white/15"
                        aria-label="نماد اعتماد الکترونیکی (اینماد)"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          referrerPolicy="origin"
                          src={`https://trustseal.enamad.ir/logo.aspx?id=${encodeURIComponent(enamad.id)}&Code=${encodeURIComponent(enamad.code)}`}
                          alt="نماد اعتماد الکترونیکی"
                          width={96}
                          height={96}
                          className="h-24 w-auto object-contain"
                        />
                      </a>
                    )}
                  </div>
                </div>
              </div>
              <div className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-6 text-[12.5px] text-slate-500">
                <span>© ۱۴۰۵ تاپ هدلایت — همه حقوق محفوظ است.</span>
                <span>ساخته‌شده برای جاده‌های شب</span>
              </div>
            </div>
          </footer>
        </HideOnAdmin>
      </body>
    </html>
  );
}
