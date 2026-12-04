'use client';

import { useSyncExternalStore } from 'react';

/**
 * سبد خرید سمت مرورگر (localStorage).
 * قیمت اینجا فقط برای نمایش سریع است؛ مبلغ واقعی همیشه از /api/orders/price می‌آید.
 */
export interface CartLine {
  productId: number;
  slug: string;
  name: string;
  price: number;
  qty: number;
  max: number; // موجودی لحظه‌ی افزودن
}

const KEY = 'th-cart-v1';
const MAX_QTY = 99;
const EMPTY: CartLine[] = [];

let lines: CartLine[] | null = null;
const listeners = new Set<() => void>();

function valid(l: unknown): l is CartLine {
  const x = l as CartLine;
  return !!x && Number.isInteger(x.productId) && typeof x.slug === 'string' && typeof x.name === 'string' && Number.isInteger(x.qty) && x.qty > 0;
}

function read(): CartLine[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v.filter(valid) : [];
  } catch {
    return [];
  }
}

function snapshot(): CartLine[] {
  if (lines === null) lines = read();
  return lines;
}

function write(next: CartLine[]) {
  lines = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // حالت خصوصی یا فضای پر: سبد فقط در همین صفحه می‌ماند
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  // همگام‌سازی بین تب‌ها
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      lines = read();
      l();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener('storage', onStorage);
  };
}

export function useCart(): CartLine[] {
  return useSyncExternalStore(subscribe, snapshot, () => EMPTY);
}

export const cartCount = (ls: CartLine[]) => ls.reduce((a, l) => a + l.qty, 0);

const clamp = (q: number, max: number) => Math.max(1, Math.min(MAX_QTY, max > 0 ? max : MAX_QTY, Math.trunc(q)));

export const cart = {
  add(p: Omit<CartLine, 'qty'>, qty = 1) {
    const cur = snapshot();
    const found = cur.find((l) => l.productId === p.productId);
    write(
      found
        ? cur.map((l) => (l.productId === p.productId ? { ...l, ...p, qty: clamp(l.qty + qty, p.max) } : l))
        : [...cur, { ...p, qty: clamp(qty, p.max) }],
    );
  },
  setQty(productId: number, qty: number) {
    write(snapshot().map((l) => (l.productId === productId ? { ...l, qty: clamp(qty, l.max) } : l)));
  },
  remove(productId: number) {
    write(snapshot().filter((l) => l.productId !== productId));
  },
  clear() {
    write([]);
  },
};
