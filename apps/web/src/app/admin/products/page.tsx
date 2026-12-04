'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { adminApi, refreshSite } from '@/lib/admin';
import { fa } from '@/lib/api';

interface P {
  id: number; slug: string; name: string; kind: 'HEADLIGHT' | 'ACCESSORY';
  price: number; oldPrice: number | null; stock: number; active: boolean;
  series: string | null; base: string | null;
}
type Draft = { price: string; oldPrice: string; stock: string; active: boolean };

const toDraft = (p: P): Draft => ({ price: String(p.price), oldPrice: p.oldPrice ? String(p.oldPrice) : '', stock: String(p.stock), active: p.active });

/** ارقام فارسی و جداکننده را به عدد لاتین تبدیل می‌کند */
const digits = (s: string) => s.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[^\d]/g, '');

export default function ProductsPage() {
  const [items, setItems] = useState<P[] | null>(null);
  const [drafts, setDrafts] = useState<Record<number, Draft>>({});
  const [saving, setSaving] = useState<number | null>(null);
  const [saved, setSaved] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    adminApi<P[]>('/products')
      .then((ps) => {
        setItems(ps);
        setDrafts(Object.fromEntries(ps.map((p) => [p.id, toDraft(p)])));
      })
      .catch((e) => setError(e.message));
  }, []);

  const dirty = (p: P) => {
    const d = drafts[p.id];
    const o = toDraft(p);
    return !!d && (d.price !== o.price || d.oldPrice !== o.oldPrice || d.stock !== o.stock || d.active !== o.active);
  };

  async function save(p: P) {
    const d = drafts[p.id];
    if (!d.price || Number(d.price) <= 0) return setError(`قیمت «${p.name}» را وارد کنید`);
    setSaving(p.id);
    setError(null);
    try {
      const u = await adminApi<P>(`/products/${p.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          price: Number(d.price),
          oldPrice: d.oldPrice ? Number(d.oldPrice) : null,
          stock: Number(d.stock || 0),
          active: d.active,
        }),
      });
      await refreshSite();
      const merged = { ...p, ...u };
      setItems((xs) => xs!.map((x) => (x.id === p.id ? merged : x)));
      setDrafts((ds) => ({ ...ds, [p.id]: toDraft(merged) }));
      setSaved(p.id);
      setTimeout(() => setSaved((s) => (s === p.id ? null : s)), 1800);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(null);
    }
  }

  const set = (id: number, patch: Partial<Draft>) => setDrafts((ds) => ({ ...ds, [id]: { ...ds[id], ...patch } }));
  const shown = items?.filter((p) => !filter || p.name.includes(filter) || p.base?.toLowerCase().includes(filter.toLowerCase()));

  const num = 'mono min-h-10 w-full rounded-lg border border-white/15 bg-[#090d17] px-2.5 text-[13.5px] text-white outline-none focus:border-[color:var(--color-accent)]';

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[22px] font-bold text-white">محصولات</h1>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
        <input
          type="search"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="جستجو: نام یا پایه"
          className="min-h-11 flex-1 rounded-xl border border-white/15 bg-[#090d17] px-4 text-[14px] text-white placeholder:text-slate-500 outline-none focus:border-[color:var(--color-accent)] sm:w-64"
        />
        <Link href="/admin/products/new" className="inline-flex min-h-11 items-center rounded-xl bg-[color:var(--color-accent)] px-5 text-[14px] font-bold text-white hover:bg-[color:var(--color-accent-strong)]">+ محصول جدید</Link>
        </div>
      </div>
      <p className="mb-4 text-[13px] text-slate-400">ویرایش سریع قیمت و موجودی همین‌جا؛ برای عکس، متن و سئو روی نام کالا بزنید. قیمت‌ها به تومان.</p>

      {error && <p role="alert" className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-[13px] text-red-300">{error}</p>}

      <div className="overflow-hidden rounded-2xl bg-[#0e1422] ring-1 ring-white/10">
        {!shown ? (
          <div className="h-64 animate-pulse bg-white/5" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-[13.5px]">
              <thead className="bg-white/[0.03] text-[12px] text-slate-400">
                <tr>
                  <th className="px-4 py-3 text-start font-medium">کالا</th>
                  <th className="w-36 px-2 py-3 text-start font-medium">قیمت</th>
                  <th className="w-36 px-2 py-3 text-start font-medium">قیمت قبل</th>
                  <th className="w-24 px-2 py-3 text-start font-medium">موجودی</th>
                  <th className="w-20 px-2 py-3 text-start font-medium">فعال</th>
                  <th className="w-28 px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {shown.map((p) => {
                  const d = drafts[p.id];
                  const changed = dirty(p);
                  return (
                    <tr key={p.id} className={changed ? 'bg-amber-500/[0.07]' : p.active ? 'hover:bg-white/[0.02]' : 'opacity-50'}>
                      <td className="px-4 py-2.5">
                        <Link href={`/admin/products/${p.id}`} className="font-medium text-white hover:text-[color:var(--color-accent)]">{p.name}</Link>
                        <div className="text-[12px] text-slate-400">
                          {p.kind === 'ACCESSORY' ? 'لوازم جانبی' : p.series}
                          {p.base && <> · <span className="mono">{p.base}</span></>}
                          {Number(d.stock) <= 2 && <span className="ms-2 font-bold text-amber-400">· رو به اتمام</span>}
                        </div>
                      </td>
                      <td className="px-2 py-2.5"><input aria-label={`قیمت ${p.name}`} inputMode="numeric" className={num} value={d.price} onChange={(e) => set(p.id, { price: digits(e.target.value) })} /></td>
                      <td className="px-2 py-2.5"><input aria-label={`قیمت قبل ${p.name}`} inputMode="numeric" className={num} value={d.oldPrice} placeholder="—" onChange={(e) => set(p.id, { oldPrice: digits(e.target.value) })} /></td>
                      <td className="px-2 py-2.5"><input aria-label={`موجودی ${p.name}`} inputMode="numeric" className={num} value={d.stock} onChange={(e) => set(p.id, { stock: digits(e.target.value) })} /></td>
                      <td className="px-2 py-2.5">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={d.active}
                          aria-label={`فعال بودن ${p.name}`}
                          onClick={() => set(p.id, { active: !d.active })}
                          className={`relative h-6 w-11 rounded-full transition-colors ${d.active ? 'bg-emerald-500' : 'bg-slate-600'}`}
                        >
                          <span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ${d.active ? 'right-0.5' : 'right-[22px]'}`} />
                        </button>
                      </td>
                      <td className="px-4 py-2.5 text-end">
                        {saved === p.id ? (
                          <span className="text-[13px] font-bold text-emerald-400">✓ ذخیره شد</span>
                        ) : (
                          <button
                            type="button"
                            disabled={!changed || saving === p.id}
                            onClick={() => save(p)}
                            className="min-h-10 rounded-lg bg-[color:var(--color-accent)] px-4 text-[13px] font-bold text-white transition hover:bg-[color:var(--color-accent-strong)] disabled:invisible"
                          >
                            {saving === p.id ? '…' : 'ذخیره'}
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
      {items && <p className="mt-3 text-[12.5px] text-slate-400">{fa(items.length)} کالا</p>}
    </>
  );
}
