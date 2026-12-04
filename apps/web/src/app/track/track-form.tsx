'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { latinDigits, rememberOrder, shopApi } from '@/lib/customer';

const input = 'min-h-12 w-full rounded-xl border border-white/15 bg-[#090d17] px-4 text-[15px] text-white placeholder:text-slate-500 outline-none focus:border-[color:var(--color-accent)] focus:ring-4 focus:ring-red-500/15';

export function TrackForm() {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const c = latinDigits(code).trim().toUpperCase();
    const p = latinDigits(phone).replace(/\D/g, '');
    setBusy(true);
    setError(null);
    try {
      await shopApi('/orders/track', { method: 'POST', body: JSON.stringify({ code: c, phone: p }) });
      rememberOrder(c, p);
      router.push(`/order/${c}`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <label htmlFor="tc" className="block text-[13.5px] font-medium">کد سفارش</label>
      <input id="tc" required dir="ltr" placeholder="261107-A8A7" className={`${input} mono text-left`} value={code} onChange={(e) => setCode(e.target.value)} />
      <label htmlFor="tp" className="block text-[13.5px] font-medium">موبایل</label>
      <input id="tp" required type="tel" inputMode="tel" dir="ltr" placeholder="09121234567" className={`${input} mono text-left`} value={phone} onChange={(e) => setPhone(e.target.value)} />
      {error && <p role="alert" className="text-[13px] text-[color:var(--color-accent)]">{error}</p>}
      <button disabled={busy} className="min-h-12 w-full rounded-xl bg-[color:var(--color-accent)] font-bold text-white disabled:opacity-60">
        {busy ? '…' : 'نمایش سفارش'}
      </button>
    </form>
  );
}
