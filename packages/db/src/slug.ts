/**
 * نامک انگلیسی از نام فارسی.
 * نامک فارسی در URL به percent-encoding تبدیل می‌شود و لینک در
 * واتساپ و تلگرام به رشته‌ای طولانی و نامفهوم بدل می‌گردد.
 */
const MAP: Record<string, string> = {
  'هدلایت': 'headlight', 'لامپ': 'lamp', 'چراغ': 'light', 'پایه': 'base',
  'کن‌باس': 'canbus', 'کنباس': 'canbus', 'بای‌لد': 'biled', 'بایلد': 'biled',
  'لنزدار': 'lens', 'لنز': 'lens', 'مینی': 'mini', 'بی‌صدا': 'silent',
  'استاندارد': 'standard', 'سه‌حالته': 'tri-mode', 'سه': 'tri', 'رنگ': 'color',
  'سفید': 'white', 'آبی': 'blue', 'زرد': 'yellow', 'مه‌شکن': 'fog', 'مهشکن': 'fog',
  'نور': 'beam', 'بالا': 'high', 'پایین': 'low', 'مبدل': 'adapter',
  'مقاومت': 'resistor', 'موازی': 'parallel', 'وات': 'watt', 'اهم': 'ohm',
  'جفت': 'pair', 'سوکت': 'socket', 'تبدیل': 'convert', 'دسته‌سیم': 'harness',
  'رله': 'relay', 'مستقیم': 'direct', 'کیت': 'kit', 'پولیش': 'polish',
  'شفاف‌سازی': 'restore', 'چسب': 'sealant', 'بوتیل': 'butyl', 'آب‌بندی': 'seal',
  'پروژکتور': 'projector', 'اینچ': 'inch', 'خنک‌کننده': 'cooling', 'فن': 'fan',
  'بدون': 'no', 'با': 'with', 'برای': 'for', 'و': '',
};
const FA = '۰۱۲۳۴۵۶۷۸۹';

export function slugify(input: string): string {
  let s = input.trim().replace(/[۰-۹]/g, (d) => String(FA.indexOf(d)));
  s = s.replace(/\([^)]*\)/g, ' ');
  // طولانی‌ترین کلیدها اول، تا «سه‌حالته» قبل از «سه» جایگزین شود
  for (const fa of Object.keys(MAP).sort((a, b) => b.length - a.length)) {
    s = s.split(fa).join(` ${MAP[fa]} `);
  }
  s = s.replace(/[؀-ۿ‌]+/g, ' ').toLowerCase();
  s = s.replace(/[^a-z0-9]+/g, '-').replace(/-{2,}/g, '-').replace(/^-|-$/g, '');
  return s || `item-${Math.random().toString(36).slice(2, 8)}`;
}
