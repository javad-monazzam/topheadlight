/** اطلاعات عمومی فروشگاه (از تنظیمات پنل مدیر) */
export interface ShopInfo {
  name: string; phone: string; address: string; whatsapp: string;
  shipping: number; freeOver: number; enamad: string;
  methods: { online?: boolean; zibal?: boolean; zarinpal: boolean; card: boolean };
  card: { number: string; owner: string; bank: string } | null;
}

export const FALLBACK_SHOP: ShopInfo = {
  name: 'تاپ هدلایت', phone: '', address: '', whatsapp: '',
  shipping: 0, freeOver: 0, enamad: '',
  methods: { online: false, zibal: false, zarinpal: false, card: false }, card: null,
};

const FA = '۰۱۲۳۴۵۶۷۸۹';
const latin = (s: string) => s.replace(/[۰-۹]/g, (d) => String(FA.indexOf(d)));

/** شماره‌ی وارد شده در پنل (با هر قالبی) → لینک tel: و متن نمایشی فارسی */
export function phoneLink(raw: string): { tel: string; display: string } | null {
  const d = latin(raw).replace(/\D/g, '');
  if (d.length < 8) return null;
  const tel = d.startsWith('98') ? `+${d}` : d.startsWith('0') ? `+98${d.slice(1)}` : d;
  const display = latin(raw).trim().replace(/\d/g, (x) => FA[Number(x)]);
  return { tel, display };
}

/** لینک واتساپ: wa.me فقط شماره‌ی بین‌المللی بدون + می‌پذیرد */
export function whatsappLink(raw: string, text?: string): string | null {
  const d = latin(raw).replace(/\D/g, '');
  if (d.length < 10) return null;
  const intl = d.startsWith('0') ? `98${d.slice(1)}` : d;
  return `https://wa.me/${intl}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}
