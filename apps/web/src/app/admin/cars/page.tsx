'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { adminApi } from '@/lib/admin';

interface Row { id: number; slug: string; name: string; active: boolean; bodyLength: number; seoTitle: string | null }

/** امتیاز ساده‌ی محتوا: صفحه‌ی خودرو بدون متن یکتا رتبه نمی‌گیرد */
function contentScore(len: number) {
  if (len >= 1200) return { label: 'خوب', cls: 'bg-emerald-500/15 text-emerald-300 ring-emerald-400/30' };
  if (len >= 400) return { label: 'کوتاه', cls: 'bg-amber-500/15 text-amber-300 ring-amber-400/30' };
  return { label: len ? 'خیلی کم' : 'بدون متن', cls: 'bg-red-500/15 text-red-300 ring-red-400/30' };
}

export default function CarsPage() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminApi<Row[]>('/cars').then(setRows).catch((e) => setError(e.message));
  }, []);

  const weak = rows?.filter((r) => r.active && r.bodyLength < 400).length ?? 0;

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[22px] font-bold text-white">خودروها</h1>
        <Link href="/admin/cars/new" className="inline-flex min-h-11 items-center rounded-xl bg-[color:var(--color-accent)] px-5 text-[14px] font-bold text-white hover:bg-[color:var(--color-accent-strong)]">+ خودروی جدید</Link>
      </div>
      <p className="mb-4 max-w-2xl text-[13px] leading-6 text-slate-400">
        صفحه‌ی هر خودرو (مثل «هدلایت پژو ۲۰۶») بیشترین مشتری آماده‌ی خرید را از گوگل می‌آورد. برای هر خودرو متن یکتا بنویسید: نوع چراغ، فضای پشت چراغ، سری مناسب.
        {weak > 0 && <strong className="text-amber-400"> {weak.toLocaleString('fa-IR')} خودرو متن کافی ندارد.</strong>}
      </p>

      {error && <p role="alert" className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-[13px] text-red-300">{error}</p>}

      <div className="overflow-hidden rounded-2xl bg-[#0e1422] ring-1 ring-white/10">
        {!rows ? (
          <div className="h-48 animate-pulse bg-white/5" />
        ) : (
          <ul className="divide-y divide-white/[0.06]">
            {rows.map((r) => {
              const s = contentScore(r.bodyLength);
              return (
                <li key={r.id}>
                  <Link href={`/admin/cars/${r.id}`} className={`flex min-h-14 items-center justify-between gap-3 px-4 py-2.5 hover:bg-white/[0.03] ${r.active ? '' : 'opacity-50'}`}>
                    <span>
                      <span className="font-medium text-white">{r.name}</span>
                      <span className="mono ms-2 text-[12px] text-slate-400" dir="ltr">/headlight/{r.slug}</span>
                      {!r.active && <span className="ms-2 text-[12px] text-slate-400">(مخفی)</span>}
                    </span>
                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-[12px] font-medium ring-1 ${s.cls}`}>متن: {s.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}
