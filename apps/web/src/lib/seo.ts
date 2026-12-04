/**
 * عنوان و توضیح خودکار سئو — یک منبع برای صفحه‌ی عمومی و پیش‌نمایش پنل مدیر.
 * اگر مدیر عنوان/توضیح دستی بنویسد، همان جایگزین این‌ها می‌شود.
 */

const faN = (n: number) => n.toLocaleString('fa-IR');

export function productSeo(p: {
  name: string; kind: string; note?: string | null; base?: string | null;
  kelvin?: number | null; lumen?: number | null; seoTitle?: string | null; seoDesc?: string | null;
}) {
  const autoTitle = p.name;
  const autoDesc =
    p.kind === 'ACCESSORY'
      ? `${p.name}${p.note ? ` — ${p.note}` : ''}. ارسال به سراسر ایران و ضمانت اصالت کالا از تاپ هدلایت.`
      : `خرید ${p.name}${p.kelvin ? ` با نور ${faN(p.kelvin)} کلوین` : ''}${p.lumen ? ` و ${faN(p.lumen)} لومن` : ''}. گارانتی ۱۸ ماه تعویض، ارسال ۲ تا ۴ روزه به سراسر ایران.`;
  return {
    autoTitle,
    autoDesc,
    title: p.seoTitle?.trim() || autoTitle,
    description: (p.seoDesc?.trim() || autoDesc).slice(0, 170),
  };
}

export function carSeo(c: {
  name: string; low?: string | null; high?: string | null; fog?: string | null;
  seoTitle?: string | null; seoDesc?: string | null;
}) {
  const codes = [...new Set([c.low, c.high, c.fog].filter(Boolean))];
  const autoTitle = `هدلایت LED ${c.name}${codes.length ? ` | پایه ${codes.join(' و ')}` : ''}`;
  const parts = [
    c.low && `نور پایین پایه ${c.low}`,
    c.high && `نور بالا پایه ${c.high}`,
    c.fog && `مه‌شکن پایه ${c.fog}`,
  ].filter(Boolean);
  const autoDesc = `${c.name}${parts.length ? ` ${parts.join('، ')} دارد` : ''}. هدلایت LED سازگار با گارانتی تعویض و ارسال به سراسر ایران.`;
  return {
    autoTitle,
    autoDesc,
    title: c.seoTitle?.trim() || autoTitle,
    description: (c.seoDesc?.trim() || autoDesc).slice(0, 170),
  };
}
