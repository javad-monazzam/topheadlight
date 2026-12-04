/** کلاینت API — همه‌ی فراخوانی‌ها سمت سرور انجام می‌شوند (RSC) */
const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export async function api<T>(
  path: string,
  init?: RequestInit & { revalidate?: number },
): Promise<T> {
  const { revalidate, ...rest } = init ?? {};
  const res = await fetch(`${BASE}/api${path}`, {
    ...rest,
    headers: { 'Content-Type': 'application/json', ...(rest.headers ?? {}) },
    // ISR: صفحه‌ی محصول هر ۵ دقیقه تازه می‌شود، نه در هر بازدید
    next: revalidate === undefined ? undefined : { revalidate },
    cache: revalidate === undefined && !rest.method ? 'no-store' : undefined,
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`API ${res.status}: ${body.slice(0, 200)}`);
  }
  return res.json() as Promise<T>;
}

/** فراخوانی ایمن برای صفحات لیست و بیلد Docker وقتی API موقتاً در دسترس نیست */
export async function apiSafe<T>(
  path: string,
  fallback: T,
  init?: RequestInit & { revalidate?: number },
): Promise<T> {
  try {
    return await api<T>(path, init);
  } catch {
    return fallback;
  }
}

export const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

/* ---------- انواع ---------- */
export interface Product {
  id: number; slug: string; name: string; kind: 'HEADLIGHT' | 'ACCESSORY';
  note: string | null; kelvin: number | null; lumen: number | null; watt: number | null;
  price: number; oldPrice: number | null; stock: number; image: string | null; imageAlt?: string | null;
  seriesName?: string | null; seriesSlug?: string | null;
  baseCode?: string | null; baseSlug?: string | null;
}
export interface CarBase { id: number; slug: string; code: string; usage: string | null; intro: string | null }
export interface Car {
  id: number; slug: string; name: string; body: string | null; reflector: boolean;
  seoTitle?: string | null; seoDesc?: string | null;
  low: CarBase | null; high: CarBase | null; fog: CarBase | null; products: Product[];
}
export interface CarListItem { id: number; slug: string; name: string; reflector: boolean; bases: string[] }

/* ---------- کمک‌کارها ---------- */
export const fa = (n: number) => n.toLocaleString('fa-IR');
export const toman = (n: number) => `${fa(n)} تومان`;

/** رنگ پرتو از روی دمای رنگ — همان داده، به‌عنوان نشانه‌ی بصری */
export function kelvinHex(k: number | null): string {
  if (!k) return '#F4FAFF';
  const map: [number, string][] = [
    [3000, '#FFA733'], [4300, '#FFE0B0'], [6000, '#F4FAFF'], [8000, '#B9D8FF'],
  ];
  return map.reduce((a, b) => (Math.abs(b[0] - k) < Math.abs(a[0] - k) ? b : a))[1];
}
