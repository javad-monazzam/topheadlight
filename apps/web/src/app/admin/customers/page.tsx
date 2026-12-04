'use client';

import { useCallback, useEffect, useState } from 'react';
import { adminApi, faDate } from '@/lib/admin';
import { fa, toman } from '@/lib/api';

interface CustomerRow {
  id: number;
  phone: string;
  name: string | null;
  city: string | null;
  discountPercent: number;
  orderCount: number;
  spent: number;
  createdAt: string | null;
  lastLogin: string | null;
}

interface List {
  rows: CustomerRow[];
  total: number;
  page: number;
  pages: number;
}

const PRESETS = [0, 5, 10, 15, 20, 30];

const digits = (s: string) =>
  s
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[^\d]/g, '');

const clampPct = (v: number) => Math.max(0, Math.min(100, Math.trunc(v || 0)));

export default function CustomersPage() {
  const [list, setList] = useState<List | null>(null);
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [savedId, setSavedId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  // افزودن / تنظیم سریع تخفیف با شماره موبایل
  const [newPhone, setNewPhone] = useState('');
  const [newName, setNewName] = useState('');
  const [newPct, setNewPct] = useState('10');
  const [adding, setAdding] = useState(false);
  const [addMsg, setAddMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setQuery(q);
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [q]);

  const load = useCallback(() => {
    const p = new URLSearchParams();
    if (query.trim()) p.set('q', query.trim());
    p.set('page', String(page));
    adminApi<List>(`/customers?${p}`)
      .then((res) => {
        setList(res);
        setDrafts(Object.fromEntries(res.rows.map((r) => [r.id, String(r.discountPercent)])));
        setError(null);
      })
      .catch((e) => setError(e.message));
  }, [query, page]);

  useEffect(load, [load]);

  async function saveDiscount(c: CustomerRow) {
    const val = clampPct(Number(drafts[c.id] ?? c.discountPercent));
    setSavingId(c.id);
    setError(null);
    try {
      const updated = await adminApi<CustomerRow>(`/customers/${c.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ discountPercent: val }),
      });
      setList((prev) =>
        prev
          ? {
              ...prev,
              rows: prev.rows.map((r) => (r.id === c.id ? { ...r, discountPercent: updated.discountPercent } : r)),
            }
          : prev,
      );
      setDrafts((ds) => ({ ...ds, [c.id]: String(updated.discountPercent) }));
      setSavedId(c.id);
      setTimeout(() => setSavedId((s) => (s === c.id ? null : s)), 1800);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSavingId(null);
    }
  }

  async function addCustomer(e: React.FormEvent) {
    e.preventDefault();
    setAdding(true);
    setAddMsg(null);
    try {
      const pct = clampPct(Number(digits(newPct)));
      await adminApi('/customers', {
        method: 'POST',
        body: JSON.stringify({
          phone: newPhone.trim(),
          name: newName.trim() || undefined,
          discountPercent: pct,
        }),
      });
      setNewPhone('');
      setNewName('');
      setNewPct('10');
      setAddMsg({ ok: true, text: `تخفیف ٪${fa(pct)} برای این شماره ثبت شد.` });
      load();
    } catch (e) {
      setAddMsg({ ok: false, text: (e as Error).message });
    } finally {
      setAdding(false);
    }
  }

  const input =
    'min-h-11 rounded-xl border border-white/15 bg-[#090d17] px-3.5 text-[14px] text-white placeholder:text-slate-500 outline-none transition focus:border-[color:var(--color-accent)] focus:ring-4 focus:ring-red-500/15';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold text-white">مشتریان و تخفیف اختصاصی</h1>
          <p className="mt-1 text-[13px] text-slate-400">
            برای هر مشتری یک درصد تخفیف (۰ تا ۱۰۰٪) تعریف کنید؛ هنگام ورود با موبایل، تخفیف خودکار در سبد و پرداخت اعمال می‌شود.
          </p>
        </div>
      </div>

      {/* ---------- افزودن یا تنظیم تخفیف سریع ---------- */}
      <form onSubmit={addCustomer} className="rounded-2xl bg-[#0e1422] p-5 ring-1 ring-white/10">
        <h2 className="mb-3 text-[15px] font-bold text-white">تنظیم تخفیف برای شماره موبایل</h2>
        <div className="grid gap-3 sm:grid-cols-[1.2fr_1.2fr_0.9fr_auto]">
          <input
            required
            dir="ltr"
            inputMode="tel"
            placeholder="09121234567"
            aria-label="شماره موبایل مشتری"
            className={`${input} mono text-left`}
            value={newPhone}
            onChange={(e) => setNewPhone(e.target.value)}
          />
          <input
            placeholder="نام مشتری (اختیاری)"
            aria-label="نام مشتری"
            className={input}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <div className="relative">
            <input
              dir="ltr"
              inputMode="numeric"
              aria-label="درصد تخفیف"
              className={`${input} mono w-full ps-8 text-left`}
              value={newPct}
              onChange={(e) => setNewPct(String(clampPct(Number(digits(e.target.value)))))}
            />
            <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[13px] text-slate-400">%</span>
          </div>
          <button
            disabled={adding}
            className="min-h-11 rounded-xl bg-[color:var(--color-accent)] px-6 text-[14px] font-bold text-white transition hover:bg-[color:var(--color-accent-strong)] disabled:opacity-50"
          >
            {adding ? 'در حال ثبت…' : 'ثبت تخفیف'}
          </button>
        </div>
        {addMsg && (
          <p role="status" className={`mt-3 text-[13px] font-medium ${addMsg.ok ? 'text-emerald-400' : 'text-red-400'}`}>
            {addMsg.text}
          </p>
        )}
      </form>

      {/* ---------- جستجو ---------- */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="جستجو: شماره موبایل، نام یا شهر"
          className={`${input} w-full sm:max-w-sm`}
        />
        {list && <span className="text-[13px] text-slate-400">{fa(list.total)} مشتری</span>}
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-[13px] text-red-300">
          {error}
        </p>
      )}

      {/* ---------- جدول مشتریان ---------- */}
      <div className="overflow-hidden rounded-2xl bg-[#0e1422] ring-1 ring-white/10">
        {!list ? (
          <div className="h-52 animate-pulse bg-white/5" />
        ) : !list.rows.length ? (
          <p className="px-6 py-14 text-center text-[14px] text-slate-400">
            {query ? 'مشتری با این مشخصات پیدا نشد.' : 'هنوز مشتری ثبت نشده است.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-[13.5px]">
              <thead className="bg-white/[0.03] text-[12px] text-slate-400">
                <tr>
                  <th className="px-4 py-3 text-start font-medium">مشتری</th>
                  <th className="px-4 py-3 text-start font-medium">سفارش‌ها</th>
                  <th className="px-4 py-3 text-start font-medium">مجموع خرید</th>
                  <th className="px-4 py-3 text-start font-medium">آخرین ورود</th>
                  <th className="px-4 py-3 text-start font-medium">درصد تخفیف اختصاصی</th>
                  <th className="w-28 px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {list.rows.map((c) => {
                  const val = drafts[c.id] ?? String(c.discountPercent);
                  const dirty = Number(val || 0) !== c.discountPercent;
                  return (
                    <tr key={c.id} className={dirty ? 'bg-amber-500/[0.06]' : 'hover:bg-white/[0.02]'}>
                      <td className="px-4 py-3">
                        <div className="mono font-bold text-white">{c.phone}</div>
                        <div className="text-[12px] text-slate-400">
                          {c.name || 'بدون نام'}
                          {c.city ? ` · ${c.city}` : ''}
                        </div>
                      </td>
                      <td className="mono px-4 py-3 text-slate-200">{fa(c.orderCount)}</td>
                      <td className="mono px-4 py-3 text-slate-200">{c.spent ? toman(c.spent) : '—'}</td>
                      <td className="px-4 py-3 text-[12.5px] text-slate-400">
                        {c.lastLogin ? faDate(c.lastLogin) : 'هنوز وارد نشده'}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <div className="relative w-20">
                            <input
                              dir="ltr"
                              inputMode="numeric"
                              aria-label={`درصد تخفیف ${c.phone}`}
                              className="mono min-h-9 w-full rounded-lg border border-white/15 bg-[#090d17] px-2.5 ps-6 text-left text-[13.5px] font-bold text-white outline-none focus:border-[color:var(--color-accent)]"
                              value={val}
                              onChange={(e) =>
                                setDrafts((ds) => ({
                                  ...ds,
                                  [c.id]: String(clampPct(Number(digits(e.target.value)))),
                                }))
                              }
                            />
                            <span className="pointer-events-none absolute top-1/2 left-2 -translate-y-1/2 text-[11.5px] text-slate-400">%</span>
                          </div>
                          {PRESETS.map((p) => (
                            <button
                              key={p}
                              type="button"
                              onClick={() => setDrafts((ds) => ({ ...ds, [c.id]: String(p) }))}
                              className={`mono rounded-lg px-2 py-1 text-[11.5px] ring-1 transition ${
                                Number(val) === p
                                  ? 'bg-[color:var(--color-accent)]/20 text-red-300 ring-[color:var(--color-accent)]/50'
                                  : 'bg-white/[0.04] text-slate-400 ring-white/10 hover:bg-white/10 hover:text-white'
                              }`}
                            >
                              {fa(p)}٪
                            </button>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-end">
                        {savedId === c.id ? (
                          <span className="text-[13px] font-bold text-emerald-400">✓ ذخیره شد</span>
                        ) : (
                          <button
                            type="button"
                            disabled={!dirty || savingId === c.id}
                            onClick={() => saveDiscount(c)}
                            className="min-h-9 rounded-lg bg-[color:var(--color-accent)] px-4 text-[13px] font-bold text-white transition hover:bg-[color:var(--color-accent-strong)] disabled:invisible"
                          >
                            {savingId === c.id ? '…' : 'ذخیره'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {list && list.pages > 1 && (
        <div className="flex items-center justify-center gap-2 text-[13px]">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
            className="min-h-10 rounded-lg bg-[#0e1422] px-4 text-white ring-1 ring-white/10 disabled:opacity-40"
          >
            قبلی
          </button>
          <span className="text-slate-400">
            صفحه {fa(page)} از {fa(list.pages)}
          </span>
          <button
            type="button"
            disabled={page >= list.pages}
            onClick={() => setPage(page + 1)}
            className="min-h-10 rounded-lg bg-[#0e1422] px-4 text-white ring-1 ring-white/10 disabled:opacity-40"
          >
            بعدی
          </button>
        </div>
      )}
    </div>
  );
}
