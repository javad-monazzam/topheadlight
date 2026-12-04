import { db, sql } from './index';
import * as t from './schema';
import { slugify } from './slug';
import bcrypt from 'bcryptjs';

async function main() {
  console.log('\u25b8 پاک‌سازی');
  // شناسه‌ها هم از ۱ شروع می‌شوند
  await db.execute(sql`TRUNCATE order_items, orders, otp_codes, customers, products, cars, bases, series, admins, settings RESTART IDENTITY CASCADE`);

  console.log('\u25b8 پایه‌ها');
  const baseRows = await db.insert(t.bases).values([
    { slug: 'h1', code: 'H1', altCode: '448', usage: 'نور بالا', order: 1,
      intro: 'پایه H1 معمولاً برای نور بالا استفاده می‌شود. یک زبانه‌ی فلزی ساده دارد و با فشار داخل سوکت جا می‌رود.' },
    { slug: 'h4', code: 'H4', altCode: '472', usage: 'نور بالا و پایین یکپارچه', order: 2,
      intro: 'پایه H4 پرکاربردترین پایه در خودروهای داخلی است. یک لامپ هم نور بالا و هم نور پایین را می‌دهد، پس هنگام خرید هدلایت LED حتماً باید مدل دوحالته بگیرید.' },
    { slug: 'h7', code: 'H7', altCode: '499', usage: 'نور پایین', order: 3,
      intro: 'پایه H7 در بیشتر خودروهایی که نور بالا و پایین جدا دارند، برای نور پایین به کار می‌رود.' },
    { slug: 'h11', code: 'H11', altCode: '711', usage: 'مه‌شکن و نور پایین', order: 4,
      intro: 'پایه H11 هم در مه‌شکن و هم در نور پایین بعضی خودروهای جدیدتر دیده می‌شود.' },
    { slug: 'hb3', code: 'HB3', altCode: '9005', usage: 'نور بالا', order: 5,
      intro: 'پایه HB3 که با کد 9005 هم شناخته می‌شود، بیشتر در خودروهای وارداتی و مدل‌های جدید برای نور بالا استفاده می‌شود.' },
    { slug: 'hb4', code: 'HB4', altCode: '9006', usage: 'نور پایین و مه‌شکن', order: 6,
      intro: 'پایه HB4 با کد 9006 نیز شناخته می‌شود و در خودروهای وارداتی رایج است.' },
  ]).returning();
  const B: Record<string, number> = {};
  for (const b of baseRows) B[b.slug] = b.id;

  console.log('\u25b8 سری‌ها');
  const seriesRows = await db.insert(t.series).values([
    { slug: 'canbus', name: 'کن‌باس', order: 1,
      intro: 'سری کن‌باس مدار داخلی دارد که جلوی خطای چراغ روی داشبورد را می‌گیرد. برای خودروهایی که سیستم کنترل سلامت لامپ دارند، بدون نیاز به مبدل جداگانه.' },
    { slug: 'biled-lens', name: 'بای‌لد لنزدار', order: 2,
      intro: 'لنز پروژکتور داخل هدلایت، پرتو را کنترل می‌کند و خط برش تیزی می‌سازد. بهترین گزینه برای چراغ‌های کاسه‌ای که با LED معمولی نورشان پخش می‌شود.' },
    { slug: 'mini-silent', name: 'مینی بی‌صدا', order: 3,
      intro: 'به‌جای فن، هیت‌سینک مسی دارد. قطعه‌ی متحرکی ندارد که خراب شود و جای کمی پشت چراغ می‌گیرد.' },
    { slug: 'tri-mode', name: 'سه‌حالته', order: 4,
      intro: 'با خاموش و روشن کردن چراغ، رنگ نور بین زرد و سفید عوض می‌شود. زرد برای مه و باران، سفید برای جاده‌ی خشک.' },
    { slug: 'standard', name: 'استاندارد', order: 5,
      intro: 'مدل پایه بدون مدار کن‌باس. برای خودروهایی که سیستم کنترل سلامت لامپ ندارند مناسب است و ارزان‌تر تمام می‌شود.' },
  ]).returning();
  const S: Record<string, number> = {};
  for (const s of seriesRows) S[s.slug] = s.id;

  console.log('\u25b8 خودروها');
  await db.insert(t.cars).values([
    { slug: 'peugeot-206', name: 'پژو ۲۰۶', reflector: true, lowBaseId: B.h7, highBaseId: B.h1, fogBaseId: B.h11,
      body: 'چراغ جلوی پژو ۲۰۶ از نوع کاسه‌ای است، نه پروژکتوری. کاسه طوری طراحی شده که نور را از رشته‌ی باریک لامپ هالوژن بگیرد و به شکل مشخصی روی جاده بیندازد.\n\nاین یعنی اگر هدلایت LED با تراشه‌های نامرتب بگذارید، نور به‌جای جاده روی درخت‌ها و چشم راننده‌ی روبه‌رو پخش می‌شود. سری کن‌باس برای بیشتر ۲۰۶ها کافی است؛ اگر جاده زیاد می‌روید، بای‌لد لنزدار تفاوت واقعی می‌سازد.' },
    { slug: 'pride-131', name: 'پراید ۱۳۱', reflector: true, lowBaseId: B.h4, highBaseId: B.h4, fogBaseId: B.h11,
      body: 'پراید ۱۳۱ برای نور بالا و پایین از یک لامپ H4 استفاده می‌کند. پس هدلایتی بخرید که هر دو حالت را داشته باشد؛ مدل تک‌حالته نور بالا را از کار می‌اندازد.\n\nفضای پشت چراغ پراید محدود است. اگر درپوش پلاستیکی جای کافی برای بدنه‌ی فن‌دار ندارد، سری مینی بی‌صدا با هیت‌سینک مسی انتخاب درست‌تری است.' },
    { slug: 'tiba', name: 'تیبا', reflector: true, lowBaseId: B.h4, highBaseId: B.h4, fogBaseId: B.h11,
      body: 'تیبا هم مثل پراید از پایه H4 دوحالته استفاده می‌کند. چراغ کاسه‌ای است، پس آرایش تراشه‌ها از عدد لومن مهم‌تر است.' },
    { slug: 'samand', name: 'سمند', reflector: true, lowBaseId: B.h7, highBaseId: B.h1, fogBaseId: B.h11,
      body: 'سمند نور پایین H7 و نور بالا H1 دارد؛ برای تعویض کامل باید هر دو را بخرید. خرید فقط یکی یعنی نیمی از کار.' },
    { slug: 'dena', name: 'دنا', reflector: false, lowBaseId: B.h7, highBaseId: B.h7, fogBaseId: B.h11,
      body: 'دنا در بیشتر تیپ‌ها چراغ پروژکتوری دارد. این خبر خوبی است: عدسی پرتو را دوباره جمع می‌کند و خطای کوچک در موقعیت تراشه‌ها را جبران می‌کند، پس سری کن‌باس معمولی هم نتیجه‌ی خوبی می‌دهد.' },
    { slug: 'shahin', name: 'شاهین', reflector: false, lowBaseId: B.h11, highBaseId: B.hb3, fogBaseId: B.h11,
      body: 'شاهین سیستم کنترل سلامت لامپ دارد، پس حتماً سری کن‌باس بگیرید؛ وگرنه چراغ هشدار روی داشبورد روشن می‌شود یا نور چشمک می‌زند.' },
    { slug: 'quick', name: 'کوییک', reflector: true, lowBaseId: B.h4, highBaseId: B.h4, fogBaseId: B.h11,
      body: 'کوییک از خانواده‌ی ساینا و تیبا است و همان پایه H4 دوحالته را دارد.' },
    { slug: 'peugeot-207', name: 'پژو ۲۰۷', reflector: true, lowBaseId: B.h7, highBaseId: B.h1, fogBaseId: B.h11,
      body: 'پایه‌ی نور پایین ۲۰۷ مثل ۲۰۶ است (H7)، اما شکل کاسه و فضای پشت چراغ فرق دارد. قبل از خرید سری فن‌دار، جای پشت چراغ را اندازه بگیرید.' },
  ]);

  console.log('\u25b8 محصولات');
  const HL: [string, string, string, number, number, number, number, number, number][] = [
    ['هدلایت LED کن‌باس پایه H4', 'canbus', 'h4', 6000, 8000, 45, 2450000, 2890000, 12],
    ['هدلایت LED کن‌باس پایه H7', 'canbus', 'h7', 6000, 7200, 40, 2380000, 0, 9],
    ['هدلایت LED کن‌باس پایه H11', 'canbus', 'h11', 6000, 6400, 36, 1980000, 0, 7],
    ['هدلایت LED پایه HB3 نور بالا', 'standard', 'hb3', 6000, 7600, 45, 2290000, 0, 5],
    ['هدلایت LED پایه H1', 'standard', 'h1', 6000, 6000, 36, 1890000, 0, 6],
    ['هدلایت LED پایه HB4', 'standard', 'hb4', 6000, 6800, 40, 2150000, 0, 4],
    ['هدلایت LED بای‌لد لنزدار پایه H4', 'biled-lens', 'h4', 6000, 11000, 55, 5900000, 0, 3],
    ['هدلایت LED بای‌لد لنزدار پایه H7', 'biled-lens', 'h7', 6000, 10500, 55, 5700000, 0, 3],
    ['هدلایت LED مینی بدون فن پایه H7', 'mini-silent', 'h7', 6000, 5400, 30, 1740000, 0, 8],
    ['هدلایت LED مینی بدون فن پایه H4', 'mini-silent', 'h4', 6000, 5200, 30, 1690000, 0, 6],
    ['هدلایت LED سه‌حالته پایه H4', 'tri-mode', 'h4', 4300, 7000, 45, 3100000, 0, 5],
    ['هدلایت LED زرد مه‌شکن پایه H11', 'tri-mode', 'h11', 3000, 4200, 30, 1560000, 0, 0],
  ];
  await db.insert(t.products).values(HL.map(([name, sr, bs, kelvin, lumen, watt, price, oldPrice, stock]) => ({
    slug: slugify(name), name, kind: 'HEADLIGHT' as const,
    kelvin, lumen, watt, price, oldPrice: oldPrice || null, stock,
    seriesId: S[sr], baseId: B[bs],
  })));

  const AC: [string, string, number, number][] = [
    ['مبدل کن‌باس هدلایت LED', 'رفع خطای چراغ روی داشبورد', 480000, 20],
    ['مقاومت موازی ۵۰ وات ۶ اهم (جفت)', 'جایگزین ارزان‌تر کن‌باس', 260000, 25],
    ['لنز پروژکتور بای‌لد ۲.۵ اینچ', 'برای کنترل پرتو در چراغ کاسه‌ای', 4900000, 3],
    ['سوکت تبدیل پایه H4 به H7', 'نصب بدون تغییر دسته‌سیم', 145000, 30],
    ['دسته‌سیم رله مستقیم هدلایت', 'کاهش افت ولتاژ و نور کم', 690000, 10],
    ['کیت پولیش و شفاف‌سازی چراغ', 'رفع کدری و زردی شیشه چراغ', 720000, 14],
    ['چسب بوتیل آب‌بندی چراغ', 'بعد از باز کردن کاسه چراغ', 195000, 18],
  ];
  await db.insert(t.products).values(AC.map(([name, note, price, stock]) => ({
    slug: slugify(name), name, kind: 'ACCESSORY' as const, note, price, stock,
  })));

  console.log('\u25b8 مدیر و تنظیمات');
  await db.insert(t.admins).values({ username: 'admin', password: await bcrypt.hash('admin12345', 10) });
  await db.insert(t.settings).values(Object.entries({
    shop_name: 'تاپ هدلایت', phone: '۰۲۱-۰۰۰۰۰۰۰۰', address: 'تهران، نشانی فروشگاه',
    whatsapp: '989120000000', card: '6037-9977-0000-0000', card_owner: 'نام صاحب حساب',
    bank: 'بانک ملی', shipping: '90000', free_over: '2000000',
    enamad_code: '', zibal_on: '1', zarinpal_on: '1', card_on: '1',
  }).map(([key, value]) => ({ key, value })));

  console.log('\u2705 انجام شد');
  console.log('   مدیر: admin / admin12345 — حتماً عوضش کنید');
}

main()
  .then(() => db.$client.end())
  .catch((e) => { console.error(e); process.exit(1); });
