import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

/**
 * پاک کردن کش صفحات بعد از ذخیره در پنل مدیر — تغییر بلافاصله روی سایت و sitemap می‌نشیند.
 * فقط با توکن معتبر مدیر؛ اعتبار توکن را خود API می‌سنجد.
 */
export async function POST(req: Request) {
  const auth = req.headers.get('authorization') ?? '';
  if (!auth.startsWith('Bearer ')) return NextResponse.json({ ok: false }, { status: 401 });

  const me = await fetch(`${API}/api/admin/me`, { headers: { authorization: auth }, cache: 'no-store' }).catch(() => null);
  if (!me?.ok) return NextResponse.json({ ok: false }, { status: 401 });

  // کل سایت کوچک است؛ بازسازی همه‌ی صفحات (منو، فهرست‌ها، sitemap) ساده‌ترین راه درست است
  revalidatePath('/', 'layout');
  return NextResponse.json({ ok: true });
}
