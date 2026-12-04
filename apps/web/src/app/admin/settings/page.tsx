'use client';

import { useEffect, useState } from 'react';
import { adminApi, refreshSite } from '@/lib/admin';

type S = Record<string, string>;

const GROUPS: { title: string; fields: { key: string; label: string; hint?: string; ltr?: boolean; toggle?: boolean }[] }[] = [
  {
    title: 'فروشگاه',
    fields: [
      { key: 'shop_name', label: 'نام فروشگاه' },
      { key: 'phone', label: 'تلفن' },
      { key: 'whatsapp', label: 'واتساپ', hint: 'با کد کشور، بدون صفر: 989120000000', ltr: true },
      { key: 'address', label: 'نشانی' },
      { key: 'enamad_code', label: 'کد / توکن اینماد', hint: 'توکن متاتگ اینماد (یا لینک/کد trustseal.enamad.ir برای نمایش لوگو در فوتر)', ltr: true },
    ],
  },
  {
    title: 'ارسال',
    fields: [
      { key: 'shipping', label: 'هزینه‌ی ارسال (تومان)', ltr: true },
      { key: 'free_over', label: 'ارسال رایگان برای خرید بالای (تومان)', hint: '۰ یعنی ارسال رایگان نداریم', ltr: true },
    ],
  },
  {
    title: 'پرداخت',
    fields: [
      { key: 'zibal_on', label: 'درگاه آنلاین (زیبال) فعال باشد', toggle: true },
      { key: 'zibal_sandbox', label: 'حالت آزمایشی (سندباکس) زیبال — برای پرداخت واقعی خاموش کنید', toggle: true },
      { key: 'zibal_merchant', label: 'مرچنت‌کد (توکن) درگاه زیبال', hint: 'توکن دریافتی از پنل زیبال (اگر خالی بماند از .env خوانده می‌شود)', ltr: true },
      { key: 'card_on', label: 'کارت‌به‌کارت فعال باشد', toggle: true },
      { key: 'card', label: 'شماره کارت', ltr: true },
      { key: 'card_owner', label: 'نام صاحب کارت' },
      { key: 'bank', label: 'بانک' },
    ],
  },
];

const input = 'min-h-11 w-full rounded-xl border border-white/15 bg-[#090d17] px-3.5 text-[14px] text-white placeholder:text-slate-500 outline-none focus:border-[color:var(--color-accent)] focus:ring-4 focus:ring-red-500/15';

export default function SettingsPage() {
  const [orig, setOrig] = useState<S | null>(null);
  const [vals, setVals] = useState<S>({});
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    adminApi<S>('/settings').then((s) => { setOrig(s); setVals(s); }).catch((e) => setMsg({ ok: false, text: e.message }));
  }, []);

  const changed = orig ? Object.keys(vals).filter((k) => vals[k] !== orig[k]) : [];

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!changed.length) return;
    setBusy(true);
    setMsg(null);
    try {
      const values = Object.fromEntries(changed.map((k) => [k, vals[k].trim()]));
      const s = await adminApi<S>('/settings', { method: 'PATCH', body: JSON.stringify({ values }) });
      setOrig(s);
      setVals(s);
      await refreshSite();
      setMsg({ ok: true, text: 'تنظیمات ذخیره شد' });
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-2xl">
      <h1 className="mb-5 text-[22px] font-bold text-white">تنظیمات</h1>

      {!orig ? (
        msg ? <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-[13px] text-red-300">{msg.text}</p> : <div className="h-72 animate-pulse rounded-2xl bg-white/5" />
      ) : (
        <form onSubmit={save} className="space-y-5">
          {GROUPS.map((g) => (
            <fieldset key={g.title} className="rounded-2xl bg-[#0e1422] p-5 ring-1 ring-white/10">
              <legend className="sr-only">{g.title}</legend>
              <h2 className="mb-4 text-[15px] font-bold text-white">{g.title}</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {g.fields.map((f) =>
                  f.toggle ? (
                    <label key={f.key} className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-xl bg-white/[0.04] px-3.5 ring-1 ring-white/10 sm:col-span-2">
                      <span className="text-[14px] text-slate-200">{f.label}</span>
                      <input
                        type="checkbox"
                        className="size-5 accent-[color:var(--color-accent)]"
                        checked={vals[f.key] === '1'}
                        onChange={(e) => setVals({ ...vals, [f.key]: e.target.checked ? '1' : '0' })}
                      />
                    </label>
                  ) : (
                    <div key={f.key} className={f.key === 'address' || f.key === 'zibal_merchant' ? 'sm:col-span-2' : ''}>
                      <label htmlFor={f.key} className="mb-1.5 block text-[13px] font-medium text-slate-200">{f.label}</label>
                      <input id={f.key} dir={f.ltr ? 'ltr' : undefined} className={`${input} ${f.ltr ? 'mono text-left' : ''}`} value={vals[f.key] ?? ''} onChange={(e) => setVals({ ...vals, [f.key]: e.target.value })} />
                      {f.hint && <p className="mt-1 text-[12px] text-slate-400">{f.hint}</p>}
                    </div>
                  ),
                )}
              </div>
            </fieldset>
          ))}

          <div className="sticky bottom-4 flex items-center gap-3 rounded-2xl bg-[#0e1422]/90 p-3 ring-1 ring-white/15 backdrop-blur-xl">
            <button disabled={busy || !changed.length} className="min-h-11 rounded-xl bg-[color:var(--color-accent)] px-6 font-bold text-white transition hover:bg-[color:var(--color-accent-strong)] disabled:opacity-40">
              {busy ? 'در حال ذخیره…' : 'ذخیره تغییرات'}
            </button>
            {msg ? (
              <span role="status" className={`text-[13px] font-medium ${msg.ok ? 'text-emerald-400' : 'text-red-400'}`}>{msg.text}</span>
            ) : changed.length ? (
              <span className="text-[13px] text-slate-400">{changed.length} مورد تغییر کرده</span>
            ) : null}
          </div>
        </form>
      )}

      <PasswordForm />
    </div>
  );
}

function PasswordForm() {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [repeat, setRepeat] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (next !== repeat) return setMsg({ ok: false, text: 'تکرار رمز جدید یکسان نیست' });
    setBusy(true);
    setMsg(null);
    try {
      await adminApi('/password', { method: 'POST', body: JSON.stringify({ current, next }) });
      setMsg({ ok: true, text: 'رمز عوض شد' });
      setCurrent(''); setNext(''); setRepeat('');
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-8 rounded-2xl bg-[#0e1422] p-5 ring-1 ring-white/10">
      <h2 className="mb-1 text-[15px] font-bold text-white">تغییر رمز مدیر</h2>
      <p className="mb-4 text-[12.5px] text-slate-400">رمز پیش‌فرض admin12345 را حتماً قبل از راه‌اندازی عوض کنید. حداقل ۱۰ کاراکتر.</p>
      <div className="grid gap-3 sm:grid-cols-3">
        <input type="password" dir="ltr" autoComplete="current-password" placeholder="رمز فعلی" className={input} value={current} onChange={(e) => setCurrent(e.target.value)} required />
        <input type="password" dir="ltr" autoComplete="new-password" placeholder="رمز جدید" minLength={10} className={input} value={next} onChange={(e) => setNext(e.target.value)} required />
        <input type="password" dir="ltr" autoComplete="new-password" placeholder="تکرار رمز جدید" minLength={10} className={input} value={repeat} onChange={(e) => setRepeat(e.target.value)} required />
      </div>
      <div className="mt-4 flex items-center gap-3">
        <button disabled={busy} className="min-h-11 rounded-xl bg-white/10 px-6 font-bold text-white hover:bg-white/15 disabled:opacity-50">تغییر رمز</button>
        {msg && <span role="status" className={`text-[13px] font-medium ${msg.ok ? 'text-emerald-400' : 'text-red-400'}`}>{msg.text}</span>}
      </div>
    </form>
  );
}
