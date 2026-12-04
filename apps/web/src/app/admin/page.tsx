'use client';

import { useCallback, useEffect, useState } from 'react';
import { adminApi, faDate, METHOD, STATUS } from '@/lib/admin';
import { fa, toman } from '@/lib/api';

interface Row { id: number; code: string; name: string; phone: string; city: string; total: number; method: string; status: string; createdAt: string }
interface List { rows: Row[]; total: number; page: number; pages: number }
interface Stats { byStatus: Record<string, number>; todayOrders: number; todayRevenue: number; lowStock: number }
interface Detail extends Row {
  postal: string | null; address: string; note: string | null; itemsTotal: number; discountPercent: number; discountAmount: number; shipping: number;
  refId: string | null; receipt: string | null;
  items: { id: number; name: string; price: number; qty: number }[];
}

const FILTERS = ['', 'PENDING', 'RECEIPT', 'PAID', 'SHIPPED', 'CANCELLED'] as const;

export default function OrdersPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [list, setList] = useState<List | null>(null);
  const [status, setStatus] = useState<string>('');
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<number | null>(null);

  // جستجو بعد از مکث تایپ
  useEffect(() => {
    const t = setTimeout(() => { setQuery(q); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [q]);

  const load = useCallback(() => {
    const p = new URLSearchParams();
    if (status) p.set('status', status);
    if (query.trim()) p.set('q', query.trim());
    p.set('page', String(page));
    adminApi<List>(`/orders?${p}`).then(setList).catch((e) => setError(e.message));
    adminApi<Stats>('/stats').then(setStats).catch(() => {});
  }, [status, query, page]);

  useEffect(load, [load]);

  const needsAction = (stats?.byStatus.RECEIPT ?? 0) + (stats?.byStatus.PAID ?? 0);

  return (
    <>
      <h1 className="mb-5 text-[22px] font-bold text-white">سفارش‌ها</h1>

      {/* ---------- خلاصه ---------- */}
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="سفارش امروز" value={stats ? fa(stats.todayOrders) : '…'} />
        <Stat label="فروش قطعی امروز" value={stats ? toman(stats.todayRevenue) : '…'} />
        <Stat label="منتظر اقدام شما" value={stats ? fa(needsAction) : '…'} hint="رسیدهای ارسال‌شده + پرداخت‌شده‌های ارسال‌نشده" tone={needsAction ? 'warn' : undefined} />
        <Stat label="کالای رو به اتمام" value={stats ? fa(stats.lowStock) : '…'} hint="موجودی ۲ یا کمتر" tone={stats?.lowStock ? 'warn' : undefined} />
      </div>

      {/* ---------- فیلتر ---------- */}
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="flex gap-1 overflow-x-auto rounded-xl bg-[#0e1422] p-1 ring-1 ring-white/10">
          {FILTERS.map((s) => (
            <button
              key={s || 'all'}
              type="button"
              onClick={() => { setStatus(s); setPage(1); }}
              aria-pressed={status === s}
              className="min-h-9 shrink-0 rounded-lg px-3 text-[13px] font-medium text-slate-300 hover:bg-white/[0.06] hover:text-white aria-pressed:bg-[color:var(--color-accent)] aria-pressed:text-white"
            >
              {s ? STATUS[s].label : 'همه'}
              {s && stats?.byStatus[s] ? <span className="mono ms-1.5 opacity-70">{stats.byStatus[s]}</span> : null}
            </button>
          ))}
        </div>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="جستجو: کد سفارش، موبایل یا نام"
          className="min-h-11 flex-1 rounded-xl border border-white/15 bg-[#090d17] px-4 text-[14px] text-white placeholder:text-slate-500 outline-none focus:border-[color:var(--color-accent)] lg:max-w-xs"
        />
      </div>

      {error && <p role="alert" className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-[13px] text-red-300">{error}</p>}

      {/* ---------- جدول ---------- */}
      <div className="overflow-hidden rounded-2xl bg-[#0e1422] ring-1 ring-white/10">
        {!list ? (
          <div className="h-48 animate-pulse bg-white/5" />
        ) : !list.rows.length ? (
          <p className="px-6 py-16 text-center text-[14px] text-slate-400">
            {query || status ? 'سفارشی با این فیلتر پیدا نشد.' : 'هنوز سفارشی ثبت نشده است.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-[13.5px]">
              <thead className="bg-white/[0.03] text-[12px] text-slate-400">
                <tr>
                  <th className="px-4 py-3 text-start font-medium">کد</th>
                  <th className="px-4 py-3 text-start font-medium">مشتری</th>
                  <th className="px-4 py-3 text-start font-medium">مبلغ</th>
                  <th className="px-4 py-3 text-start font-medium">روش</th>
                  <th className="px-4 py-3 text-start font-medium">وضعیت</th>
                  <th className="px-4 py-3 text-start font-medium">زمان</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {list.rows.map((r) => (
                  <tr key={r.id} className="cursor-pointer hover:bg-white/[0.03]" onClick={() => setOpenId(r.id)}>
                    <td className="px-4 py-3">
                      <button type="button" className="mono font-bold text-white hover:text-[color:var(--color-accent)]" onClick={(e) => { e.stopPropagation(); setOpenId(r.id); }}>
                        {r.code}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-white">{r.name}</div>
                      <div className="mono text-[12px] text-slate-400">{r.phone} · {r.city}</div>
                    </td>
                    <td className="mono px-4 py-3 font-bold text-white">{toman(r.total)}</td>
                    <td className="px-4 py-3 text-slate-300">{METHOD[r.method] ?? r.method}</td>
                    <td className="px-4 py-3"><Badge status={r.status} /></td>
                    <td className="px-4 py-3 text-[12.5px] text-slate-400">{faDate(r.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {list && list.pages > 1 && (
        <div className="mt-4 flex items-center justify-center gap-2 text-[13px]">
          <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="min-h-10 rounded-lg bg-[#0e1422] px-4 text-white ring-1 ring-white/10 disabled:opacity-40">قبلی</button>
          <span className="text-slate-400">صفحه {fa(page)} از {fa(list.pages)}</span>
          <button type="button" disabled={page >= list.pages} onClick={() => setPage(page + 1)} className="min-h-10 rounded-lg bg-[#0e1422] px-4 text-white ring-1 ring-white/10 disabled:opacity-40">بعدی</button>
        </div>
      )}

      {openId !== null && <OrderDrawer id={openId} onClose={() => setOpenId(null)} onChanged={load} />}
    </>
  );
}

function Stat({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: 'warn' }) {
  return (
    <div className={`rounded-2xl bg-[#0e1422] p-4 ring-1 ${tone === 'warn' ? 'ring-amber-400/50' : 'ring-white/10'}`} title={hint}>
      <div className="mb-1 text-[12.5px] text-slate-400">{label}</div>
      <div className="mono text-[19px] font-bold text-white">{value}</div>
    </div>
  );
}

function Badge({ status }: { status: string }) {
  const s = STATUS[status] ?? { label: status, cls: 'bg-slate-100 text-slate-600 ring-slate-200' };
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[12px] font-medium ring-1 ${s.cls}`}>{s.label}</span>;
}

/* ---------- جزئیات سفارش ---------- */

// کارهای منطقی بعدی برای هر وضعیت
const NEXT: Record<string, { status: string; label: string; primary?: boolean }[]> = {
  PENDING: [{ status: 'PAID', label: 'تأیید پرداخت', primary: true }, { status: 'CANCELLED', label: 'لغو' }],
  RECEIPT: [{ status: 'PAID', label: 'رسید تأیید شد', primary: true }, { status: 'PENDING', label: 'رد رسید' }, { status: 'CANCELLED', label: 'لغو' }],
  PAID: [{ status: 'SHIPPED', label: 'ارسال شد', primary: true }, { status: 'CANCELLED', label: 'لغو' }],
  SHIPPED: [],
  CANCELLED: [{ status: 'PENDING', label: 'بازگردانی به در انتظار' }],
};

function OrderDrawer({ id, onClose, onChanged }: { id: number; onClose: () => void; onChanged: () => void }) {
  const [o, setO] = useState<Detail | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminApi<Detail>(`/orders/${id}`).then(setO).catch((e) => setError(e.message));
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [id, onClose]);

  async function change(status: string) {
    if (status === 'CANCELLED' && !confirm('این سفارش لغو شود؟')) return;
    setBusy(status);
    setError(null);
    try {
      setO(await adminApi<Detail>(`/orders/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }));
      onChanged();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  const actions = o ? NEXT[o.status] ?? [] : [];

  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      {/* ms-auto در RTL یعنی چسبیده به سمت چپ */}
      <aside role="dialog" aria-modal="true" aria-label="جزئیات سفارش" className="relative ms-auto flex h-full w-full max-w-md flex-col border-r border-white/10 bg-[#0e1422] text-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <h2 className="mono text-[17px] font-bold">{o?.code ?? '…'}</h2>
          <button type="button" onClick={onClose} className="grid size-10 place-items-center rounded-full text-[22px] text-slate-300 hover:bg-white/10 hover:text-white" aria-label="بستن">×</button>
        </div>

        {!o ? (
          <div className="m-5 h-40 animate-pulse rounded-xl bg-white/5" />
        ) : (
          <div className="flex-1 space-y-5 overflow-y-auto p-5 text-[14px]">
            <div className="flex items-center justify-between">
              <Badge status={o.status} />
              <span className="text-[12.5px] text-slate-400">{faDate(o.createdAt)}</span>
            </div>

            <section>
              <h3 className="mb-2 text-[12.5px] font-bold text-slate-400">گیرنده</h3>
              <p className="font-bold">{o.name}</p>
              <p className="mono text-slate-300"><a href={`tel:${o.phone}`} className="hover:underline">{o.phone}</a></p>
              <p className="mt-1 leading-7 text-slate-300">{o.city}، {o.address}</p>
              {o.postal && <p className="text-[13px] text-slate-400">کد پستی: <span className="mono">{o.postal}</span></p>}
              {o.note && <p className="mt-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-[13px] text-amber-200">یادداشت: {o.note}</p>}
            </section>

            <section>
              <h3 className="mb-2 text-[12.5px] font-bold text-slate-400">اقلام</h3>
              <ul className="divide-y divide-white/[0.06] rounded-xl bg-[#090d17] ring-1 ring-white/10">
                {o.items.map((it) => (
                  <li key={it.id} className="flex justify-between gap-3 px-3 py-2.5">
                    <span>{it.name} <span className="mono text-slate-400">×{fa(it.qty)}</span></span>
                    <span className="mono shrink-0">{toman(it.price * it.qty)}</span>
                  </li>
                ))}
              </ul>
              <dl className="mt-3 space-y-1.5 text-[13.5px]">
                <div className="flex justify-between"><dt className="text-slate-400">جمع کالاها</dt><dd className="mono">{toman(o.itemsTotal)}</dd></div>
                {o.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-400">
                    <dt>تخفیف اختصاصی مشتری (٪{fa(o.discountPercent)})</dt>
                    <dd className="mono">−{toman(o.discountAmount)}</dd>
                  </div>
                )}
                <div className="flex justify-between"><dt className="text-slate-400">ارسال</dt><dd className="mono">{o.shipping ? toman(o.shipping) : 'رایگان'}</dd></div>
                <div className="flex justify-between border-t border-white/10 pt-2 font-bold"><dt>جمع نهایی</dt><dd className="mono">{toman(o.total)}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-400">روش پرداخت</dt><dd>{METHOD[o.method] ?? o.method}</dd></div>
                {o.refId && <div className="flex justify-between"><dt className="text-slate-400">کد پیگیری</dt><dd className="mono">{o.refId}</dd></div>}
              </dl>
            </section>
          </div>
        )}

        {error && <p role="alert" className="mx-5 mb-2 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-[13px] text-red-300">{error}</p>}

        {actions.length > 0 && (
          <div className="border-t border-white/10 p-4">
            <div className="flex flex-wrap gap-2">
              {actions.map((a) => (
                <button
                  key={a.status}
                  type="button"
                  disabled={!!busy}
                  onClick={() => change(a.status)}
                  className={`min-h-11 rounded-xl px-4 text-[14px] font-bold transition disabled:opacity-50 ${
                    a.primary ? 'flex-1 bg-[color:var(--color-accent)] text-white hover:bg-[color:var(--color-accent-strong)]' : a.status === 'CANCELLED' ? 'text-red-400 hover:bg-red-500/10' : 'bg-white/10 text-white hover:bg-white/15'
                  }`}
                >
                  {busy === a.status ? '…' : a.label}
                </button>
              ))}
            </div>
            {(o?.status === 'PENDING' || o?.status === 'RECEIPT') && (
              <p className="mt-2 text-[12px] text-slate-400">با تأیید پرداخت، موجودی کالاها خودکار کم می‌شود.</p>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
