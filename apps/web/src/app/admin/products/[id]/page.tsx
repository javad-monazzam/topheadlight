'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { adminApi, adminUpload, refreshSite } from '@/lib/admin';
import { productSeo } from '@/lib/seo';
import { SITE } from '@/lib/api';
import { Field, SaveBar, Section, SeoBox, Toggle, digits, faNum, inputCls, numOrNull } from '../../form';

interface Meta { series: { id: number; name: string }[]; bases: { id: number; code: string; usage: string | null }[] }
interface Product {
  id: number; slug: string; name: string; kind: 'HEADLIGHT' | 'ACCESSORY';
  price: number; oldPrice: number | null; stock: number; active: boolean;
  seriesId: number | null; baseId: number | null; kelvin: number | null; lumen: number | null; watt: number | null;
  note: string | null; body: string | null; seoTitle: string | null; seoDesc: string | null;
  image: string | null; imageAlt: string | null;
}

type Form = {
  name: string; slug: string; kind: 'HEADLIGHT' | 'ACCESSORY';
  price: string; oldPrice: string; stock: string; active: boolean;
  seriesId: string; baseId: string; kelvin: string; lumen: string; watt: string;
  note: string; body: string; seoTitle: string; seoDesc: string; imageAlt: string;
};

const EMPTY: Form = {
  name: '', slug: '', kind: 'HEADLIGHT', price: '', oldPrice: '', stock: '0', active: true,
  seriesId: '', baseId: '', kelvin: '6000', lumen: '', watt: '',
  note: '', body: '', seoTitle: '', seoDesc: '', imageAlt: '',
};

const toForm = (p: Product): Form => ({
  name: p.name, slug: p.slug, kind: p.kind,
  price: String(p.price), oldPrice: p.oldPrice ? String(p.oldPrice) : '', stock: String(p.stock), active: p.active,
  seriesId: p.seriesId ? String(p.seriesId) : '', baseId: p.baseId ? String(p.baseId) : '',
  kelvin: p.kelvin ? String(p.kelvin) : '', lumen: p.lumen ? String(p.lumen) : '', watt: p.watt ? String(p.watt) : '',
  note: p.note ?? '', body: p.body ?? '', seoTitle: p.seoTitle ?? '', seoDesc: p.seoDesc ?? '', imageAlt: p.imageAlt ?? '',
});

export default function ProductEditor() {
  const { id } = useParams<{ id: string }>();
  const isNew = id === 'new';
  const router = useRouter();

  const [meta, setMeta] = useState<Meta | null>(null);
  const [orig, setOrig] = useState<Form | null>(isNew ? EMPTY : null);
  const [f, setF] = useState<Form>(EMPTY);
  const [image, setImage] = useState<string | null>(null);
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    adminApi<Meta>('/meta').then(setMeta).catch((e) => setMsg({ ok: false, text: e.message }));
    if (!isNew) {
      adminApi<Product>(`/products/${id}`)
        .then((p) => { const v = toForm(p); setOrig(v); setF(v); setImage(p.image); })
        .catch((e) => setMsg({ ok: false, text: e.message }));
    }
  }, [id, isNew]);

  // نامک پیشنهادی از روی نام، تا وقتی مدیر خودش دست نزده
  const slugReq = useRef(0);
  useEffect(() => {
    if (slugTouched || !f.name.trim()) return;
    const n = ++slugReq.current;
    const t = setTimeout(() => {
      adminApi<{ slug: string }>(`/slug?name=${encodeURIComponent(f.name)}`)
        .then((r) => n === slugReq.current && setF((x) => ({ ...x, slug: r.slug })))
        .catch(() => {});
    }, 400);
    return () => clearTimeout(t);
  }, [f.name, slugTouched]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => { setF((x) => ({ ...x, [k]: v })); setMsg(null); };
  const dirty = !!orig && JSON.stringify(orig) !== JSON.stringify(f);
  const isAcc = f.kind === 'ACCESSORY';
  const baseCode = meta?.bases.find((b) => String(b.id) === f.baseId)?.code ?? null;
  const seo = useMemo(
    () => productSeo({ name: f.name || 'نام کالا', kind: f.kind, note: f.note, base: baseCode, kelvin: numOrNull(f.kelvin), lumen: numOrNull(f.lumen) }),
    [f.name, f.kind, f.note, baseCode, f.kelvin, f.lumen],
  );

  // جلوگیری از بستن تصادفی صفحه با تغییرات ذخیره‌نشده
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [dirty]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!f.price || Number(f.price) <= 0) return setMsg({ ok: false, text: 'قیمت را وارد کنید' });
    setBusy(true);
    setMsg(null);
    const body = {
      name: f.name, slug: f.slug, kind: f.kind,
      price: Number(f.price), oldPrice: numOrNull(f.oldPrice), stock: Number(f.stock || 0), active: f.active,
      seriesId: numOrNull(f.seriesId), baseId: numOrNull(f.baseId),
      kelvin: numOrNull(f.kelvin), lumen: numOrNull(f.lumen), watt: numOrNull(f.watt),
      note: f.note, body: f.body, seoTitle: f.seoTitle, seoDesc: f.seoDesc, imageAlt: f.imageAlt,
    };
    try {
      const p = await adminApi<Product & { previousSlug?: string | null }>(isNew ? '/products' : `/products/${id}`, {
        method: isNew ? 'POST' : 'PUT',
        body: JSON.stringify(body),
      });
      await refreshSite();
      const v = toForm(p);
      setOrig(v);
      setF(v);
      if (isNew) {
        router.replace(`/admin/products/${p.id}?created=1`);
        return;
      }
      setMsg({
        ok: true,
        text: p.previousSlug
          ? `ذخیره شد. نشانی صفحه عوض شد؛ لینک‌های قبلی به /product/${p.previousSlug} دیگر کار نمی‌کنند.`
          : 'ذخیره شد و روی سایت اعمال شد',
      });
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  if (!orig || !meta) {
    return msg ? <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-[13px] text-red-300">{msg.text}</p> : <div className="h-96 animate-pulse rounded-2xl bg-white/5" />;
  }

  return (
    <form onSubmit={save} className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/admin/products" className="text-[13px] text-slate-400 hover:text-white">→ محصولات</Link>
          <h1 className="text-[22px] font-bold text-white">{isNew ? 'محصول جدید' : f.name || 'ویرایش محصول'}</h1>
        </div>
        {!isNew && (
          <Link href={`/product/${orig.slug}`} target="_blank" className="text-[13px] font-medium text-[color:var(--color-accent)] hover:underline">
            مشاهده در سایت ↗
          </Link>
        )}
      </div>
      <Created />

      <Section title="اطلاعات اصلی">
        <div className="flex gap-2 sm:col-span-2" role="radiogroup" aria-label="نوع کالا">
          {(['HEADLIGHT', 'ACCESSORY'] as const).map((k) => (
            <button key={k} type="button" role="radio" aria-checked={f.kind === k} onClick={() => set('kind', k)}
              className="min-h-11 flex-1 rounded-xl bg-[#090d17] text-[14px] font-medium text-slate-300 ring-1 ring-white/15 aria-checked:bg-[color:var(--color-accent)] aria-checked:text-white aria-checked:ring-[color:var(--color-accent)]">
              {k === 'HEADLIGHT' ? 'هدلایت' : 'لوازم جانبی'}
            </button>
          ))}
        </div>
        <Field label="نام کالا" full hint="نامی که مشتری جستجو می‌کند، مثل «هدلایت LED کن‌باس پایه H7».">
          {(i) => <input id={i} required minLength={3} className={inputCls} value={f.name} onChange={(e) => set('name', e.target.value)} />}
        </Field>
        <Field label="نامک (آدرس صفحه)" full hint={<>انگلیسی، با خط تیره. <span className="mono" dir="ltr">{SITE}/product/{f.slug || '…'}</span>{!isNew && ' — بعد از انتشار، تغییرش لینک‌ها و رتبه‌ی قبلی را از بین می‌برد.'}</>}>
          {(i) => <input id={i} dir="ltr" className={`${inputCls} mono`} value={f.slug} onChange={(e) => { setSlugTouched(true); set('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-')); }} />}
        </Field>
        <Field label="توضیح کوتاه" full hint="یک خط، زیر نام در کارت محصول. مثلاً «رفع خطای چراغ روی داشبورد».">
          {(i) => <input id={i} maxLength={200} className={inputCls} value={f.note} onChange={(e) => set('note', e.target.value)} />}
        </Field>
        <Toggle checked={f.active} onChange={(v) => set('active', v)} label="نمایش در سایت" desc="خاموش: صفحه از سایت و sitemap حذف می‌شود." />
      </Section>

      <Section title="قیمت و موجودی" desc="به تومان.">
        <Field label="قیمت فروش" hint={faNum(f.price) && `${faNum(f.price)} تومان`}>
          {(i) => <input id={i} required inputMode="numeric" dir="ltr" className={`${inputCls} mono`} value={f.price} onChange={(e) => set('price', digits(e.target.value))} />}
        </Field>
        <Field label="قیمت قبل از تخفیف" hint="اختیاری؛ باید بیشتر از قیمت فروش باشد.">
          {(i) => <input id={i} inputMode="numeric" dir="ltr" className={`${inputCls} mono`} value={f.oldPrice} onChange={(e) => set('oldPrice', digits(e.target.value))} />}
        </Field>
        <Field label="موجودی انبار">
          {(i) => <input id={i} inputMode="numeric" dir="ltr" className={`${inputCls} mono`} value={f.stock} onChange={(e) => set('stock', digits(e.target.value))} />}
        </Field>
      </Section>

      <Section title={isAcc ? 'سازگاری' : 'مشخصات فنی'} desc={isAcc ? 'اگر این قطعه مخصوص پایه‌ی خاصی است انتخاب کنید.' : 'پایه تعیین می‌کند محصول در صفحه‌ی کدام خودروها نمایش داده شود.'}>
        <Field label="پایه">
          {(i) => (
            <select id={i} className={inputCls} value={f.baseId} onChange={(e) => set('baseId', e.target.value)} required={!isAcc}>
              <option value="">{isAcc ? '— بدون پایه —' : 'انتخاب کنید'}</option>
              {meta.bases.map((b) => <option key={b.id} value={b.id}>{b.code}{b.usage ? ` — ${b.usage}` : ''}</option>)}
            </select>
          )}
        </Field>
        {!isAcc && (
          <>
            <Field label="سری">
              {(i) => (
                <select id={i} className={inputCls} value={f.seriesId} onChange={(e) => set('seriesId', e.target.value)} required>
                  <option value="">انتخاب کنید</option>
                  {meta.series.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              )}
            </Field>
            <Field label="دمای رنگ (کلوین)" hint="۳۰۰۰ زرد، ۴۳۰۰ سفید گرم، ۶۰۰۰ سفید، ۸۰۰۰ مایل به آبی">
              {(i) => <input id={i} inputMode="numeric" dir="ltr" className={`${inputCls} mono`} value={f.kelvin} onChange={(e) => set('kelvin', digits(e.target.value))} />}
            </Field>
            <Field label="شدت نور (لومن)">
              {(i) => <input id={i} inputMode="numeric" dir="ltr" className={`${inputCls} mono`} value={f.lumen} onChange={(e) => set('lumen', digits(e.target.value))} />}
            </Field>
            <Field label="توان (وات)">
              {(i) => <input id={i} inputMode="numeric" dir="ltr" className={`${inputCls} mono`} value={f.watt} onChange={(e) => set('watt', digits(e.target.value))} />}
            </Field>
          </>
        )}
      </Section>

      {!isNew ? (
        <ImageBox id={Number(id)} image={image} onChange={setImage} alt={f.imageAlt} onAlt={(v) => set('imageAlt', v)} name={f.name} />
      ) : (
        <p className="rounded-2xl bg-[#0e1422] p-5 text-[13px] text-slate-400 ring-1 ring-white/10">عکس را بعد از ذخیره‌ی اول می‌توانید اضافه کنید.</p>
      )}

      <Section title="متن صفحه" desc="مهم‌ترین بخش برای سئو. متن یکتا و کاربردی بنویسید، نه کپی از سایت دیگر.">
        <Field label="توضیحات کامل" full count={f.body.length} max={20000}
          hint="پاراگراف‌ها را با یک خط خالی جدا کنید. از تجربه‌ی نصب، خودروهای مناسب و تفاوت با مدل‌های دیگر بنویسید. حداقل ۱۵۰ کلمه پیشنهاد می‌شود.">
          {(i) => <textarea id={i} rows={10} className={`${inputCls} py-3 leading-8`} value={f.body} onChange={(e) => set('body', e.target.value)} />}
        </Field>
        <p className="text-[12px] text-slate-400 sm:col-span-2">
          {f.body.trim() ? `${f.body.trim().split(/\s+/).length.toLocaleString('fa-IR')} کلمه` : 'بدون متن، صفحه شانس کمی برای رتبه گرفتن دارد.'}
        </p>
      </Section>

      <SeoBox
        title={f.seoTitle} desc={f.seoDesc}
        onTitle={(v) => set('seoTitle', v)} onDesc={(v) => set('seoDesc', v)}
        autoTitle={seo.autoTitle} autoDesc={seo.autoDesc}
        url={`${SITE.replace(/^https?:\/\//, '')} › product › ${f.slug || '…'}`}
      />

      <SaveBar busy={busy} dirty={dirty || isNew} msg={msg} label={isNew ? 'ایجاد محصول' : 'ذخیره'} />
    </form>
  );
}

function Created() {
  const [show, setShow] = useState(false);
  useEffect(() => setShow(new URLSearchParams(location.search).has('created')), []);
  if (!show) return null;
  return <p role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-[13.5px] text-emerald-300">محصول ایجاد شد و روی سایت است. حالا عکس اضافه کنید.</p>;
}

function ImageBox({ id, image, onChange, alt, onAlt, name }: { id: number; image: string | null; onChange: (s: string | null) => void; alt: string; onAlt: (v: string) => void; name: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  async function upload(file?: File) {
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) return setErr('حجم عکس حداکثر ۳ مگابایت');
    setBusy(true);
    setErr(null);
    try {
      const r = await adminUpload<{ image: string }>(`/products/${id}/image`, file);
      onChange(r.image);
      await refreshSite();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  }

  async function remove() {
    if (!confirm('عکس حذف شود؟')) return;
    setBusy(true);
    try {
      await adminApi(`/products/${id}/image`, { method: 'DELETE' });
      onChange(null);
      await refreshSite();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Section title="عکس محصول" desc="گوگل برای نمایش محصول در نتایج، عکس واقعی لازم دارد. مربعی، حداقل ۸۰۰×۸۰۰، WebP یا JPG، کمتر از ۳۰۰ کیلوبایت.">
      <div className="flex items-start gap-4 sm:col-span-2">
        <div className="grid size-32 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#090d17] ring-1 ring-white/15">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt={alt || name} className="size-full object-cover" />
          ) : (
            <span className="text-[12px] text-slate-500">بدون عکس</span>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
          <button type="button" disabled={busy} onClick={() => input.current?.click()} className="min-h-10 rounded-xl bg-white/10 px-4 text-[13px] font-bold text-white hover:bg-white/15 disabled:opacity-50">
            {busy ? 'در حال آپلود…' : image ? 'تعویض عکس' : 'انتخاب عکس'}
          </button>
          {image && <button type="button" disabled={busy} onClick={remove} className="min-h-10 rounded-xl px-4 text-[13px] text-red-400 hover:bg-red-500/10">حذف عکس</button>}
          {err && <p role="alert" className="text-[12.5px] text-red-400">{err}</p>}
        </div>
      </div>
      <Field label="متن جایگزین عکس (alt)" full hint="آنچه در عکس دیده می‌شود، برای جستجوی تصویری گوگل و نابینایان. خالی = نام کالا. با دکمه‌ی ذخیره‌ی پایین صفحه ثبت می‌شود.">
        {(i) => <input id={i} maxLength={160} className={inputCls} value={alt} placeholder={name} onChange={(e) => onAlt(e.target.value)} />}
      </Field>
    </Section>
  );
}
