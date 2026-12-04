'use client';

import { useId } from 'react';

/* ---------- اجزای مشترک فرم‌های پنل ---------- */

export const inputCls =
  'min-h-11 w-full rounded-xl border border-white/15 bg-[#090d17] px-3.5 text-[14px] text-white placeholder:text-slate-500 outline-none transition focus:border-[color:var(--color-accent)] focus:ring-4 focus:ring-red-500/15';

export function Section({ title, desc, children }: { title: string; desc?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-[#0e1422] p-5 ring-1 ring-white/10">
      <h2 className="text-[15px] font-bold text-white">{title}</h2>
      {desc && <p className="mt-0.5 text-[12.5px] text-slate-400">{desc}</p>}
      <div className="mt-4 grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

export function Field({
  label, hint, full, children, count, max,
}: { label: string; hint?: React.ReactNode; full?: boolean; children: (id: string) => React.ReactNode; count?: number; max?: number }) {
  const id = useId();
  return (
    <div className={full ? 'sm:col-span-2' : ''}>
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-[13px] font-medium text-slate-200">{label}</label>
        {max !== undefined && count !== undefined && (
          <span className={`mono text-[11.5px] ${count > max ? 'font-bold text-red-400' : 'text-slate-400'}`}>{count}/{max}</span>
        )}
      </div>
      {children(id)}
      {hint && <p className="mt-1 text-[12px] leading-5 text-slate-400">{hint}</p>}
    </div>
  );
}

/** عدد با ارقام فارسی یا لاتین؛ خروجی رشته‌ی ارقام لاتین */
export const digits = (s: string) => s.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[^\d]/g, '');
export const numOrNull = (s: string) => (s === '' ? null : Number(s));
export const faNum = (s: string) => (s ? Number(s).toLocaleString('fa-IR') : '');

export function Toggle({ checked, onChange, label, desc }: { checked: boolean; onChange: (v: boolean) => void; label: string; desc?: string }) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center justify-between gap-4 rounded-xl bg-white/[0.04] px-4 py-2 ring-1 ring-white/10 sm:col-span-2">
      <span>
        <span className="block text-[14px] font-medium text-white">{label}</span>
        {desc && <span className="block text-[12px] text-slate-400">{desc}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? 'bg-emerald-500' : 'bg-slate-600'}`}
      >
        <span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ${checked ? 'right-0.5' : 'right-[22px]'}`} />
      </button>
    </label>
  );
}

/**
 * عنوان و توضیح سئو با پیش‌نمایش نتیجه‌ی گوگل.
 * خالی = متن خودکار (placeholder همان را نشان می‌دهد).
 */
export function SeoBox({
  title, desc, onTitle, onDesc, autoTitle, autoDesc, url,
}: {
  title: string; desc: string; onTitle: (v: string) => void; onDesc: (v: string) => void;
  autoTitle: string; autoDesc: string; url: string;
}) {
  const shownTitle = (title || autoTitle) + ' | تاپ هدلایت';
  const shownDesc = desc || autoDesc;
  return (
    <Section title="سئو — نمایش در گوگل" desc="خالی بگذارید تا متن خودکار و درستی ساخته شود. فقط وقتی متن بهتری دارید پر کنید.">
      <Field label="عنوان صفحه" full count={(title || autoTitle).length} max={60} hint="حدود ۶۰ کاراکتر. کلمه‌ی اصلی (مثلاً «هدلایت پژو ۲۰۶») اول بیاید.">
        {(id) => <input id={id} className={inputCls} value={title} placeholder={autoTitle} onChange={(e) => onTitle(e.target.value)} />}
      </Field>
      <Field label="توضیح متا" full count={shownDesc.length} max={160} hint="حدود ۱۵۰ تا ۱۶۰ کاراکتر. چیزی که کاربر را به کلیک ترغیب کند: پایه، گارانتی، ارسال.">
        {(id) => <textarea id={id} rows={3} className={`${inputCls} py-2.5 leading-7`} value={desc} placeholder={autoDesc} onChange={(e) => onDesc(e.target.value)} />}
      </Field>
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:col-span-2" aria-label="پیش‌نمایش گوگل">
        <p className="mb-2 text-[11.5px] font-bold text-slate-400">پیش‌نمایش در نتایج گوگل</p>
        <p className="mono truncate text-[12.5px] text-slate-600" dir="ltr">{url}</p>
        <p className="line-clamp-1 text-[18px] leading-7 text-[#1a0dab]">{shownTitle.length > 65 ? shownTitle.slice(0, 63) + '…' : shownTitle}</p>
        <p className="line-clamp-2 text-[13.5px] leading-6 text-slate-600">{shownDesc.length > 165 ? shownDesc.slice(0, 160) + '…' : shownDesc}</p>
      </div>
    </Section>
  );
}

export function SaveBar({ busy, dirty, msg, label = 'ذخیره' }: { busy: boolean; dirty: boolean; msg: { ok: boolean; text: string } | null; label?: string }) {
  return (
    <div className="sticky bottom-4 z-10 flex flex-wrap items-center gap-3 rounded-2xl bg-[#0e1422]/90 p-3 shadow-xl ring-1 ring-white/15 backdrop-blur-xl">
      <button disabled={busy || !dirty} className="min-h-11 rounded-xl bg-[color:var(--color-accent)] px-7 font-bold text-white transition hover:bg-[color:var(--color-accent-strong)] disabled:opacity-40">
        {busy ? 'در حال ذخیره…' : label}
      </button>
      {msg ? (
        <span role="status" className={`text-[13px] font-medium ${msg.ok ? 'text-emerald-400' : 'text-red-400'}`}>{msg.text}</span>
      ) : dirty ? (
        <span className="text-[13px] text-slate-400">تغییرات ذخیره نشده</span>
      ) : null}
    </div>
  );
}
