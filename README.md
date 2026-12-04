# تاپ هدلایت — Next.js + NestJS

فروشگاه هدلایت LED خودرو. مونوریپو با Next 16 (App Router)، NestJS 12 و Drizzle ORM.

```
apps/web     Next.js — فروشگاه، صفحات سئو، RSC + ISR
apps/api     NestJS  — کاتالوگ، سفارش، ورود پیامکی، زرین‌پال
packages/db  Drizzle — اسکیما، seed، نامک‌ساز
```

---

## راه‌اندازی

```bash
npm install
cp .env.example .env            # DATABASE_URL و JWT_SECRET را تنظیم کنید
createdb -U postgres topheadlight   # یک بار؛ Postgres 17
npm run db:push                 # ساخت جدول‌ها
npm run db:seed                 # داده‌ی نمونه
npm run dev                     # api:4000 + web:3000
```

مدیر پیش‌فرض: `admin` / `admin12345` — حتماً عوضش کنید.

---

## چرا Drizzle و نه Prisma

Prisma برای هر محیط یک باینری موتور از `binaries.prisma.sh` دانلود می‌کند. این دامنه از ایران کند یا غیرقابل دسترس است و هر `npm install` روی سرور و هر `docker build` به آن وابسته می‌شود.

Drizzle فقط TypeScript است. هیچ باینری خارجی دانلود نمی‌کند، بیلدش سریع‌تر است و ایمیج Docker کوچک‌تر می‌شود. کوئری‌هایش هم به SQL نزدیک‌ترند، که برای کوئری تطابق پایه‌ی خودرو به کار آمد.

دیتابیس PostgreSQL است با درایور `pg` (فقط جاوااسکریپت، بدون کامپایل native). آدرس اتصال از `DATABASE_URL` در `.env` ریشه خوانده می‌شود (`packages/db/src/env.ts`).

---

## تصمیم‌های فنی که دیر کشف می‌شوند

**TypeScript 6، نه 7.** نسخه ۷ هنوز API برنامه‌نویسی کامپایلر را ندارد و Nest CLI با آن بیلد نمی‌شود. تا انتشار ۷.۱ روی ۶ بمانید.

**فونت محلی.** `next/font/google` در زمان بیلد به Google وصل می‌شود. وزیرمتن در `public/fonts/` است و در `globals.css` با `@font-face` تعریف شده — صفر وابستگی خارجی.

**نامک انگلیسی.** `packages/db/src/slug.ts` واژه‌های فارسی دامنه را به انگلیسی نگاشت می‌کند. نامک فارسی در URL به percent-encoding تبدیل می‌شود و لینک در واتساپ به رشته‌ای نامفهوم بدل می‌گردد.

**مبلغ فقط سمت سرور.** `OrdersService.priceCart` قیمت را از دیتابیس می‌خواند. هر قیمتی که از کلاینت بیاید با `forbidNonWhitelisted` رد می‌شود.

**زرین‌پال idempotent.** کد ۱۰۱ یعنی قبلاً تأیید شده. `markPaid` وضعیت را چک می‌کند تا رفرش صفحه‌ی بازگشت، موجودی را دو بار کم نکند. مبلغ هم در ۱۰ ضرب می‌شود چون زرین‌پال ریال می‌گیرد.

**کد OTP هش می‌شود.** کد خام در دیتابیس نمی‌ماند؛ مقایسه با `timingSafeEqual`.

---

## سئو

| صفحه | آدرس | نوع |
|---|---|---|
| خودرو | `/headlight/peugeot-206` | SSG + ISR |
| محصول | `/product/headlight-led-canbus-base-h4` | SSG + ISR |
| پایه | `/base/h4` | SSG + ISR |
| سری | `/series/canbus` | SSG + ISR |
| همه هدلایت‌ها | `/headlights` | ISR |
| لوازم جانبی | `/accessories` | ISR |

۴۵ صفحه پیش‌رندر می‌شود، هر ۵ دقیقه تازه. `sitemap.xml` و `robots.txt` از `app/sitemap.ts` و `app/robots.ts` تولید می‌شوند و با افزودن محصول یا خودرو خودکار به‌روز می‌شوند.

داده ساختاریافته: Product، ItemList، BreadcrumbList، FAQPage، Organization.

### مهم‌ترین کاری که باید خودتان بکنید

**برای هر خودروی پرفروش متن یکتا بنویسید.** کسی که «هدلایت پراید ۱۳۱» جستجو می‌کند به خرید نزدیک‌تر است تا کسی که «هدلایت LED» می‌زند، و رقابتش بسیار کمتر است. فیلد `body` جدول `cars` همین است. صفحه‌ی بدون متن یکتا رتبه نمی‌گیرد، هرچقدر هم ساختار فنی درست باشد.

---

## استقرار روی VPS

```bash
# در .env مقدار SITE_ORIGIN را بگذارید
docker compose up -d --build
```

بعد `nginx.conf` را در `/etc/nginx/sites-available/` بگذارید، دامنه را عوض کنید، و SSL بگیرید:

```bash
certbot --nginx -d topheadlight.ir -d www.topheadlight.ir
```

Postgres در سرویس `db` اجرا می‌شود و داده‌اش در ولوم `pgdata` می‌ماند. `POSTGRES_PASSWORD` را در `.env` بگذارید. پشتیبان:

```bash
docker compose exec db pg_dump -U topheadlight topheadlight > backup.sql
```

---

## قبل از اینکه مشتری واقعی بیاید

- [ ] **سرویس پیامک.** `SMS_PROVIDER=test` یعنی کد ورود در پاسخ API برمی‌گردد. با همین حالت، هر کسی می‌تواند با شماره‌ی هر مشتری وارد شود. کاوه‌نگار یا ملی‌پیامک را تنظیم کنید.
- [ ] **زرین‌پال.** مرچنت‌کد ۳۶ کاراکتری را بگذارید و اول با `ZARINPAL_SANDBOX=true` تست کنید.
- [ ] `JWT_SECRET` را به یک رشته‌ی تصادفی طولانی عوض کنید.
- [ ] رمز مدیر را عوض کنید.
- [ ] عکس واقعی محصولات. الان SVG است؛ عکس تأمین‌کننده هم تکراری است و ارزش سئویی ندارد.
- [ ] ثبت در Google Search Console و ارسال `sitemap.xml`.
- [ ] اینماد.

---

## آنچه هنوز نیست

سبد خرید سمت کلاینت و صفحه‌ی پرداخت، پنل ادمین، آپلود عکس، صفحه‌ی مقالات. API همه‌شان را دارد (`/api/orders`، `/api/auth`، `/api/payment`) — رابط کاربری‌شان ساخته نشده.

> `npm audit` یک هشدار moderate روی `esbuild` داخل `drizzle-kit` می‌دهد. فقط ابزار توسعه است و به ایمیج پروداکشن نمی‌رود.
