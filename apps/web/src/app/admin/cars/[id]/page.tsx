'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { adminApi, refreshSite } from '@/lib/admin';
import { carSeo } from '@/lib/seo';
import { SITE } from '@/lib/api';
import { Field, SaveBar, Section, SeoBox, Toggle, inputCls, numOrNull } from '../../form';

interface Meta { bases: { id: number; code: string; usage: string | null }[] }
interface Car {
  id: number; slug: string; name: string; reflector: boolean; active: boolean;
  lowBaseId: number | null; highBaseId: number | null; fogBaseId: number | null;
  body: string | null; seoTitle: string | null; seoDesc: string | null;
}
type Form = {
  name: string; slug: string; reflector: boolean; active: boolean;
  lowBaseId: string; highBaseId: string; fogBaseId: string;
  body: string; seoTitle: string; seoDesc: string;
};

const EMPTY: Form = { name: '', slug: '', reflector: true, active: true, lowBaseId: '', highBaseId: '', fogBaseId: '', body: '', seoTitle: '', seoDesc: '' };
const toForm = (c: Car): Form => ({
  name: c.name, slug: c.slug, reflector: c.reflector, active: c.active,
  lowBaseId: c.lowBaseId ? String(c.lowBaseId) : '', highBaseId: c.highBaseId ? String(c.highBaseId) : '', fogBaseId: c.fogBaseId ? String(c.fogBaseId) : '',
  body: c.body ?? '', seoTitle: c.seoTitle ?? '', seoDesc: c.seoDesc ?? '',
});

export default function CarEditor() {
  const { id } = useParams<{ id: string }>();
  const isNew = id === 'new';
  const router = useRouter();

  const [meta, setMeta] = useState<Meta | null>(null);
  const [orig, setOrig] = useState<Form | null>(isNew ? EMPTY : null);
  const [f, setF] = useState<Form>(EMPTY);
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    adminApi<Meta>('/meta').then(setMeta).catch((e) => setMsg({ ok: false, text: e.message }));
    if (!isNew) {
      adminApi<Car>(`/cars/${id}`).then((c) => { const v = toForm(c); setOrig(v); setF(v); }).catch((e) => setMsg({ ok: false, text: e.message }));
    }
  }, [id, isNew]);

  const slugReq = useRef(0);
  useEffect(() => {
    if (slugTouched || !f.name.trim()) return;
    const n = ++slugReq.current;
    const t = setTimeout(() => {
      adminApi<{ slug: string }>(`/slug?name=${encodeURIComponent(f.name)}`).then((r) => n === slugReq.current && setF((x) => ({ ...x, slug: r.slug }))).catch(() => {});
    }, 400);
    return () => clearTimeout(t);
  }, [f.name, slugTouched]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => { setF((x) => ({ ...x, [k]: v })); setMsg(null); };
  const dirty = !!orig && JSON.stringify(orig) !== JSON.stringify(f);
  const code = (v: string) => meta?.bases.find((b) => String(b.id) === v)?.code ?? null;
  const seo = useMemo(
    () => carSeo({ name: f.name || 'نام خودرو', low: code(f.lowBaseId), high: code(f.highBaseId), fog: code(f.fogBaseId) }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [f.name, f.lowBaseId, f.highBaseId, f.fogBaseId, meta],
  );
  const words = f.body.trim() ? f.body.trim().split(/\s+/).length : 0;

  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [dirty]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const c = await adminApi<Car & { previousSlug?: string | null }>(isNew ? '/cars' : `/cars/${id}`, {
        method: isNew ? 'POST' : 'PUT',
        body: JSON.stringify({
          name: f.name, slug: f.slug, reflector: f.reflector, active: f.active,
          lowBaseId: numOrNull(f.lowBaseId), highBaseId: numOrNull(f.highBaseId), fogBaseId: numOrNull(f.fogBaseId),
          body: f.body, seoTitle: f.seoTitle, seoDesc: f.seoDesc,
        }),
      });
      await refreshSite();
      const v = toForm(c);
      setOrig(v);
      setF(v);
      if (isNew) return router.replace(`/admin/cars/${c.id}`);
      setMsg({ ok: true, text: c.previousSlug ? `ذخیره شد. نشانی صفحه عوض شد؛ لینک‌های قبلی به /headlight/${c.previousSlug} دیگر کار نمی‌کنند.` : 'ذخیره شد و روی سایت اعمال شد' });
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  if (!orig || !meta) {
    return msg ? <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-[13px] text-red-300">{msg.text}</p> : <div className="h-96 animate-pulse rounded-2xl bg-white/5" />;
  }

  const baseSelect = (k: 'lowBaseId' | 'highBaseId' | 'fogBaseId', label: string) => (
    <Field label={label}>
      {(i) => (
        <select id={i} className={inputCls} value={f[k]} onChange={(e) => set(k, e.target.value)}>
          <option value="">— ندارد —</option>
          {meta.bases.map((b) => <option key={b.id} value={b.id}>{b.code}</option>)}
        </select>
      )}
    </Field>
  );

  return (
    <form onSubmit={save} className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/admin/cars" className="text-[13px] text-slate-400 hover:text-white">→ خودروها</Link>
          <h1 className="text-[22px] font-bold text-white">{isNew ? 'خودروی جدید' : f.name}</h1>
        </div>
        {!isNew && <Link href={`/headlight/${orig.slug}`} target="_blank" className="text-[13px] font-medium text-[color:var(--color-accent)] hover:underline">مشاهده در سایت ↗</Link>}
      </div>

      <Section title="خودرو">
        <Field label="نام خودرو" hint="همان‌طور که مردم جستجو می‌کنند: «پژو ۲۰۶»، «پراید ۱۳۱».">
          {(i) => <input id={i} required className={inputCls} value={f.name} onChange={(e) => set('name', e.target.value)} />}
        </Field>
        <Field label="نامک" hint={<span className="mono" dir="ltr">/headlight/{f.slug || '…'}</span>}>
          {(i) => <input id={i} dir="ltr" className={`${inputCls} mono`} value={f.slug} onChange={(e) => { setSlugTouched(true); set('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-')); }} />}
        </Field>
        {baseSelect('lowBaseId', 'پایه‌ی نور پایین')}
        {baseSelect('highBaseId', 'پایه‌ی نور بالا')}
        {baseSelect('fogBaseId', 'پایه‌ی مه‌شکن')}
        <Toggle checked={f.reflector} onChange={(v) => set('reflector', v)} label="چراغ کاسه‌ای (رفلکتوری)" desc="خاموش = چراغ پروژکتوری/لنزدار. روی متن راهنمای صفحه اثر دارد." />
        <Toggle checked={f.active} onChange={(v) => set('active', v)} label="نمایش در سایت" />
      </Section>

      <Section title="متن یکتای صفحه" desc="این متن تعیین می‌کند صفحه در گوگل رتبه بگیرد یا نه.">
        <Field label="متن" full count={f.body.length} max={20000}
          hint="پاراگراف‌ها را با یک خط خالی جدا کنید. از تجربه‌ی واقعی بنویسید: نوع چراغ، جای پشت چراغ، خطای داشبورد، کدام سری بهتر جواب می‌دهد، نکته‌ی نصب.">
          {(i) => <textarea id={i} rows={12} className={`${inputCls} py-3 leading-8`} value={f.body} onChange={(e) => set('body', e.target.value)} />}
        </Field>
        <p className={`text-[12.5px] sm:col-span-2 ${words >= 250 ? 'text-emerald-400' : words >= 80 ? 'text-amber-400' : 'text-red-400'}`}>
          {words.toLocaleString('fa-IR')} کلمه — {words >= 250 ? 'خوب است' : 'برای رقابت در گوگل حداقل ۲۵۰ کلمه پیشنهاد می‌شود'}
        </p>
      </Section>

      <SeoBox
        title={f.seoTitle} desc={f.seoDesc}
        onTitle={(v) => set('seoTitle', v)} onDesc={(v) => set('seoDesc', v)}
        autoTitle={seo.autoTitle} autoDesc={seo.autoDesc}
        url={`${SITE.replace(/^https?:\/\//, '')} › headlight › ${f.slug || '…'}`}
      />

      <SaveBar busy={busy} dirty={dirty || isNew} msg={msg} label={isNew ? 'ایجاد خودرو' : 'ذخیره'} />
    </form>
  );
}
