'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import type { CarListItem } from '@/lib/api';

export function CarFinder({ cars }: { cars: CarListItem[] }) {
  const [q, setQ] = useState('');

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return cars;
    return cars.filter(
      (c) =>
        c.name.toLowerCase().includes(term) ||
        c.bases.some((b) => b.toLowerCase().includes(term)) ||
        c.slug.toLowerCase().includes(term),
    );
  }, [cars, q]);

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-sm">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-slate-400"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="جستجوی سریع خودرو یا پایه (مثلاً پژو، دنا، H4)..."
            aria-label="جستجوی سریع خودرو"
            className="min-h-11 w-full rounded-2xl border border-white/10 bg-white/[0.04] ps-4 pe-10 text-[14px] text-white placeholder:text-slate-500 outline-none transition focus:border-[color:var(--color-accent)] focus:bg-white/[0.06] focus:ring-4 focus:ring-red-500/15"
          />
        </div>
        {q && (
          <span className="text-[13px] text-slate-400">
            {filtered.length.toLocaleString('fa-IR')} خودرو پیدا شد
          </span>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] px-5 py-10 text-center text-[14px] text-slate-400">
          خودرویی با «{q}» پیدا نشد.{' '}
          <Link href="/headlights" className="font-bold text-[color:var(--color-accent)] hover:underline">
            مشاهده همه هدلایت‌ها
          </Link>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {filtered.map((c) => (
            <li key={c.slug}>
              <Link
                href={`/headlight/${c.slug}`}
                className="glass-card group flex min-h-[78px] items-center justify-between gap-3 rounded-2xl bg-[color:var(--color-card)] p-4 ring-1 ring-white/10 transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)] hover:ring-[color:var(--color-accent)]/50"
              >
                <span className="min-w-0">
                  <b className="block truncate text-[15.5px] text-white">{c.name}</b>
                  <span className="mono mt-0.5 block truncate text-[12px] text-[color:var(--color-muted-foreground)]">
                    {c.bases.join(' · ')}
                  </span>
                </span>
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white/[0.06] text-slate-300 ring-1 ring-white/10 transition-all group-hover:bg-[color:var(--color-accent)] group-hover:text-white group-hover:ring-[color:var(--color-accent)]">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M19 12H5m6-6-6 6 6 6" />
                  </svg>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
