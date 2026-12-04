'use client';

import { useSyncExternalStore } from 'react';

/**
 * نشست مدیر. توکن ۱۲ ساعته در sessionStorage می‌ماند:
 * با بستن مرورگر پاک می‌شود و در تب‌های دیگر نشت نمی‌کند.
 */
const KEY = 'th-admin';
type Session = { token: string; username: string } | null;

let session: Session | undefined;
const listeners = new Set<() => void>();

function read(): Session {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY) ?? 'null');
    return v && typeof v.token === 'string' ? v : null;
  } catch {
    return null;
  }
}

const snapshot = () => (session === undefined ? (session = read()) : session);

export function setSession(s: Session) {
  session = s;
  try {
    if (s) sessionStorage.setItem(KEY, JSON.stringify(s));
    else sessionStorage.removeItem(KEY);
  } catch {}
  listeners.forEach((l) => l());
}

export function useSession(): Session | undefined {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    snapshot,
    () => undefined, // سرور: هنوز معلوم نیست
  );
}

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

/** فراخوانی API مدیر؛ 401 یعنی نشست تمام شده و کاربر به صفحه‌ی ورود برمی‌گردد */
export async function adminApi<T>(path: string, init: RequestInit = {}): Promise<T> {
  const s = snapshot();
  const res = await fetch(`/api/admin${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(s ? { Authorization: `Bearer ${s.token}` } : {}),
      ...(init.headers ?? {}),
    },
    cache: 'no-store',
  });
  const body = await res.json().catch(() => ({}));
  if (res.status === 401 && path !== '/login') setSession(null);
  if (!res.ok) {
    const msg = Array.isArray(body.message) ? body.message[0] : body.message;
    throw new ApiError(msg ?? 'خطا در ارتباط با سرور', res.status);
  }
  return body as T;
}

/** بعد از هر ذخیره‌ی محتوایی: صفحات سایت فوراً تازه شوند */
export async function refreshSite() {
  const s = snapshot();
  if (!s) return;
  await fetch('/revalidate', { method: 'POST', headers: { Authorization: `Bearer ${s.token}` } }).catch(() => {});
}

/** ارسال فرم چندبخشی (آپلود عکس) */
export async function adminUpload<T>(path: string, file: File): Promise<T> {
  const s = snapshot();
  const fd = new FormData();
  fd.append('file', file);
  const res = await fetch(`/api/admin${path}`, { method: 'POST', body: fd, headers: s ? { Authorization: `Bearer ${s.token}` } : {} });
  const body = await res.json().catch(() => ({}));
  if (res.status === 401) setSession(null);
  if (!res.ok) throw new ApiError(Array.isArray(body.message) ? body.message[0] : body.message ?? 'آپلود ناموفق بود', res.status);
  return body as T;
}

/* ---------- برچسب‌ها ---------- */
export const STATUS: Record<string, { label: string; cls: string }> = {
  PENDING: { label: 'در انتظار پرداخت', cls: 'bg-amber-500/15 text-amber-300 ring-amber-400/30' },
  RECEIPT: { label: 'رسید ارسال شده', cls: 'bg-sky-500/15 text-sky-300 ring-sky-400/30' },
  PAID: { label: 'پرداخت‌شده', cls: 'bg-emerald-500/15 text-emerald-300 ring-emerald-400/30' },
  SHIPPED: { label: 'ارسال‌شده', cls: 'bg-violet-500/15 text-violet-300 ring-violet-400/30' },
  CANCELLED: { label: 'لغوشده', cls: 'bg-white/10 text-slate-300 ring-white/15' },
};
export const METHOD: Record<string, string> = { ZIBAL: 'زیبال', ZARINPAL: 'زرین‌پال', CARD: 'کارت‌به‌کارت' };

export const faDate = (d: string | Date) =>
  new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(d));
