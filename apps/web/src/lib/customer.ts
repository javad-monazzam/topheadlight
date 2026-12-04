'use client';

import { useSyncExternalStore } from 'react';

/**
 * ورود اختیاری مشتری با شماره موبایل.
 * خرید بدون ورود کاملاً ممکن است؛ ورود فقط تاریخچه‌ی سفارش و پر شدن خودکار نشانی را می‌دهد.
 */
export interface CustomerSession { token: string; phone: string }
export interface Profile { id: number; phone: string; name: string | null; city: string | null; postal: string | null; address: string | null; discountPercent: number }

const KEY = 'th-customer';
const listeners = new Set<() => void>();
let session: CustomerSession | null | undefined;

function read(): CustomerSession | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return v && typeof v.token === 'string' ? v : null;
  } catch {
    return null;
  }
}
const snapshot = () => (session === undefined ? (session = read()) : session);

export function setCustomer(s: CustomerSession | null) {
  session = s;
  try {
    if (s) localStorage.setItem(KEY, JSON.stringify(s));
    else localStorage.removeItem(KEY);
  } catch {}
  listeners.forEach((l) => l());
}

/** undefined = هنوز در مرورگر خوانده نشده (رندر سرور) */
export function useCustomer(): CustomerSession | null | undefined {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    snapshot,
    () => undefined,
  );
}

/** فراخوانی API عمومی؛ اگر مشتری وارد شده توکنش هم می‌رود */
export async function shopApi<T>(path: string, init: RequestInit = {}): Promise<T> {
  const s = snapshot();
  const res = await fetch(`/api${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(s ? { Authorization: `Bearer ${s.token}` } : {}),
      ...(init.headers ?? {}),
    },
    cache: 'no-store',
  });
  const body = await res.json().catch(() => ({}));
  if (res.status === 401 && s) setCustomer(null);
  if (!res.ok) throw new Error((Array.isArray(body.message) ? body.message[0] : body.message) ?? 'خطا در ارتباط با سرور');
  return body as T;
}

/* ---------- سفارش‌های همین مرورگر ---------- */
// برای دیدن صفحه‌ی سفارش بدون ورود، کد + موبایل لازم است؛ موبایل در آدرس صفحه نمی‌آید.
const ORDERS_KEY = 'th-orders';

export function rememberOrder(code: string, phone: string) {
  try {
    const m = JSON.parse(localStorage.getItem(ORDERS_KEY) ?? '{}');
    m[code] = phone;
    // فقط ۲۰ سفارش آخر
    const trimmed = Object.fromEntries(Object.entries(m).slice(-20));
    localStorage.setItem(ORDERS_KEY, JSON.stringify(trimmed));
  } catch {}
}

export function orderPhone(code: string): string | null {
  try {
    return JSON.parse(localStorage.getItem(ORDERS_KEY) ?? '{}')[code] ?? null;
  } catch {
    return null;
  }
}

/* ---------- آخرین نشانی (برای خرید بعدی مهمان) ---------- */
const ADDR_KEY = 'th-address';
export type Address = { name: string; phone: string; city: string; postal: string; address: string };

export function lastAddress(): Partial<Address> {
  try {
    return JSON.parse(localStorage.getItem(ADDR_KEY) ?? '{}');
  } catch {
    return {};
  }
}
export function saveAddress(a: Address) {
  try {
    localStorage.setItem(ADDR_KEY, JSON.stringify(a));
  } catch {}
}

/** ارقام فارسی/عربی → لاتین */
export const latinDigits = (s: string) =>
  s.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
