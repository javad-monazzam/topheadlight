'use client';

import { useState } from 'react';
import Link from 'next/link';

const KELVINS = [
  {
    k: 3000,
    hex: '#FFA733',
    beam: 'rgba(255, 167, 51, 0.36)',
    label: 'زرد مه‌شکن',
    hint: 'بهترین نفوذ در مه غلیظ، باران شدید و جاده‌ی خاکی',
    rain: 96,
    night: 78,
    style: 70,
  },
  {
    k: 4300,
    hex: '#FFE0B0',
    beam: 'rgba(255, 224, 176, 0.36)',
    label: 'سفید گرم فابریک',
    hint: 'نزدیک به نور زنون اصلی خودروهای لوکس؛ تعادل عالی در خشک و خیس',
    rain: 88,
    night: 90,
    style: 84,
  },
  {
    k: 6000,
    hex: '#F4FAFF',
    beam: 'rgba(244, 250, 255, 0.38)',
    label: 'سفید خالص',
    hint: 'پرفروش‌ترین — بیشترین کنتراست دید شب و خط برش تمیز',
    best: true,
    rain: 74,
    night: 97,
    style: 96,
  },
  {
    k: 8000,
    hex: '#B9D8FF',
    beam: 'rgba(185, 216, 255, 0.36)',
    label: 'سفید یخی / آبی',
    hint: 'ظاهر اسپرت و متمایز؛ مناسب شهر و مسیرهای روشن، ضعیف‌تر در باران',
    rain: 55,
    night: 80,
    style: 98,
  },
] as const;

export function KelvinSimulator() {
  const [selected, setSelected] = useState<number>(6000);
  const active = KELVINS.find((x) => x.k === selected) ?? KELVINS[2];

  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
      {/* پیش‌نمایش زنده پرتو روی جاده شب */}
      <div className="relative flex min-h-[290px] flex-col justify-between overflow-hidden rounded-3xl border border-white/10 bg-[#04060c] p-6 shadow-[var(--shadow-lift)]">
        {/* آسمان شب و افق */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-all duration-500"
          style={{
            background: `radial-gradient(ellipse 85% 60% at 50% 95%, ${active.beam} 0%, transparent 70%)`,
          }}
        />
        {/* خط جاده */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/80 via-[#0a0f1c]/70 to-transparent" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-1/2 h-28 w-[140%] -translate-x-1/2 transition-all duration-500"
          style={{
            background: `conic-gradient(from 0deg at 50% 100%, transparent 322deg, ${active.beam} 345deg, ${active.beam} 15deg, transparent 38deg)`,
            filter: 'blur(8px)',
          }}
        />
        {/* خط‌کشی وسط جاده */}
        <div aria-hidden="true" className="pointer-events-none absolute bottom-3 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2 opacity-60">
          <span className="h-2 w-1 rounded-full bg-white/40" />
          <span className="h-3.5 w-1.5 rounded-full bg-white/60" />
          <span className="h-5 w-2 rounded-full bg-white/80" />
        </div>

        {/* دو چراغ خودرو در پایین */}
        <div aria-hidden="true" className="pointer-events-none relative z-10 flex items-center justify-between text-[12px] text-slate-300">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/[0.06] px-3 py-1 ring-1 ring-white/10 backdrop-blur">
            <span className="size-2.5 rounded-full transition-colors duration-300" style={{ background: active.hex, boxShadow: `0 0 14px ${active.hex}` }} />
            شبیه‌ساز زنده پرتو جاده
          </span>
          <span className="mono font-bold text-white">{active.k}K</span>
        </div>

        <div className="relative z-10 mt-auto pt-24">
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <div>
              <h3 className="text-[20px] font-black text-white">{active.label}</h3>
              <p className="mt-1 text-[13px] text-slate-300">{active.hint}</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 rounded-2xl border border-white/10 bg-black/50 p-3 backdrop-blur-md">
            <Meter label="دید جاده شب" value={active.night} color={active.hex} />
            <Meter label="عملکرد مه و باران" value={active.rain} color={active.hex} />
            <Meter label="جلوه ظاهری" value={active.style} color={active.hex} />
          </div>
        </div>
      </div>

      {/* کارت‌های انتخاب دمای رنگ */}
      <div className="flex flex-col justify-between gap-3">
        <ul className="grid grid-cols-2 gap-3">
          {KELVINS.map((k) => {
            const on = k.k === selected;
            return (
              <li key={k.k}>
                <button
                  type="button"
                  onClick={() => setSelected(k.k)}
                  aria-pressed={on}
                  className={`group relative w-full overflow-hidden rounded-2xl p-4 text-start transition-all duration-200 ring-1 ${
                    on
                      ? 'bg-white/[0.09] ring-white/35 shadow-[0_14px_34px_-12px_rgba(0,0,0,0.8)]'
                      : 'bg-white/[0.03] ring-white/10 hover:bg-white/[0.06]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`absolute -top-12 left-1/2 size-32 -translate-x-1/2 rounded-full blur-2xl transition-opacity duration-300 ${
                      on ? 'opacity-65' : 'opacity-25 group-hover:opacity-45'
                    }`}
                    style={{ background: k.hex }}
                  />
                  <span
                    aria-hidden="true"
                    className="relative mb-3 block size-9 rounded-full ring-2 ring-white/20"
                    style={{ background: k.hex, boxShadow: `0 0 24px ${k.hex}` }}
                  />
                  <div className="relative flex items-baseline justify-between gap-2">
                    <b className="mono text-[20px] text-white">{k.k}K</b>
                    {'best' in k && k.best && (
                      <span className="rounded-full bg-[color:var(--color-accent)] px-2 py-0.5 text-[10px] font-bold text-white">
                        پرفروش
                      </span>
                    )}
                  </div>
                  <div className="relative mt-0.5 text-[13.5px] font-bold text-slate-100">{k.label}</div>
                </button>
              </li>
            );
          })}
        </ul>
        <Link
          href="/headlights"
          className="flex min-h-12 items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] px-5 text-[14px] font-bold text-white transition-colors hover:border-[color:var(--color-accent)]/60 hover:bg-[color:var(--color-accent)]/15"
        >
          <span>مشاهده هدلایت‌های موجود بر اساس کلوین و پایه</span>
          <span className="text-[color:var(--color-accent)]">←</span>
        </Link>
      </div>
    </div>
  );
}

function Meter({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-[11px] text-slate-300">
        <span>{label}</span>
        <span className="mono font-bold text-white">{value}%</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${value}%`, background: color, boxShadow: `0 0 10px ${color}` }}
        />
      </div>
    </div>
  );
}
