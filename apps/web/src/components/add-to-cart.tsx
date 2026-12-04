'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { cart, useCart } from '@/lib/cart';
import { fa } from '@/lib/api';

export function AddToCart({ p }: { p: { id: number; slug: string; name: string; price: number; stock: number } }) {
  const router = useRouter();
  const lines = useCart();
  const inCart = lines.find((l) => l.productId === p.id)?.qty ?? 0;
  const [added, setAdded] = useState(false);
  const out = p.stock < 1;
  const full = inCart >= p.stock;

  useEffect(() => {
    if (!added) return;
    const t = setTimeout(() => setAdded(false), 2200);
    return () => clearTimeout(t);
  }, [added]);

  function buyNow() {
    if (out) return;
    if (!full) {
      cart.add({ productId: p.id, slug: p.slug, name: p.name, price: p.price, max: p.stock });
    }
    router.push('/checkout');
  }

  function addOnly() {
    if (out || full) return;
    cart.add({ productId: p.id, slug: p.slug, name: p.name, price: p.price, max: p.stock });
    setAdded(true);
  }

  return (
    <div className="space-y-2.5">
      <button
        type="button"
        disabled={out}
        onClick={buyNow}
        className="min-h-13 w-full cursor-pointer rounded-2xl bg-[color:var(--color-accent)] text-[15.5px] font-bold text-white shadow-[0_12px_30px_-12px_rgba(239,35,60,0.75)] transition-[background-color,transform] duration-200 hover:bg-[color:var(--color-accent-strong)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
      >
        {out ? 'فعلاً موجود نیست' : 'خرید و ثبت سفارش'}
      </button>

      {!out && (
        <button
          type="button"
          disabled={full}
          onClick={addOnly}
          className="min-h-11 w-full cursor-pointer rounded-2xl border border-white/15 bg-white/[0.04] text-[14px] font-bold text-slate-200 transition-colors hover:bg-white/[0.09] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          {full ? 'همه‌ی موجودی در سبد شماست' : added ? '✓ به سبد اضافه شد' : 'افزودن به سبد خرید (ادامه خرید)'}
        </button>
      )}

      {/* اعلام تغییر برای صفحه‌خوان */}
      <p aria-live="polite" className="min-h-5 text-center text-[13px]">
        {inCart > 0 && (
          <>
            <span className="text-[color:var(--color-muted-foreground)]">{fa(inCart)} عدد در سبد · </span>
            <Link href="/cart" className="font-bold text-[color:var(--color-accent)] hover:underline">
              مشاهده سبد خرید
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
