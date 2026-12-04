import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { db, customers, otpCodes, orders, eq, and, gt, desc, isNull, sql } from '@th/db';
import { randomInt, timingSafeEqual, createHash } from 'node:crypto';

const OTP_TTL_SEC = 180; // ۳ دقیقه
const MAX_TRIES = 5;
const MAX_SENDS_PER_10MIN = 3;

@Injectable()
export class AuthService {
  private readonly log = new Logger('Auth');

  constructor(private readonly jwt: JwtService) {}

  /** ارقام فارسی و عربی، +۹۸ و ۰۰۹۸ را به 09xxxxxxxxx تبدیل می‌کند */
  normalizePhone(raw: string): string | null {
    const fa = '۰۱۲۳۴۵۶۷۸۹';
    const ar = '٠١٢٣٤٥٦٧٨٩';
    let s = raw.replace(/[۰-۹]/g, (d) => String(fa.indexOf(d)));
    s = s.replace(/[٠-٩]/g, (d) => String(ar.indexOf(d)));
    let d = s.replace(/\D/g, '');
    if (d.startsWith('0098')) d = '0' + d.slice(4);
    else if (d.startsWith('98') && d.length === 12) d = '0' + d.slice(2);
    else if (d.length === 10 && d.startsWith('9')) d = '0' + d;
    return /^09\d{9}$/.test(d) ? d : null;
  }

  private hash(code: string): string {
    // کد خام در دیتابیس نمی‌ماند
    return createHash('sha256').update(`${code}:${process.env.JWT_SECRET ?? 'dev'}`).digest('hex');
  }

  private async sendSms(phone: string, code: string): Promise<{ test: boolean }> {
    const provider = (process.env.SMS_PROVIDER ?? 'test').trim().toLowerCase();
    const key = (process.env.SMS_API_KEY ?? '').trim();

    if (provider === 'test' || !key) {
      // تا وقتی سرویس پیامک تنظیم نشده، کد برگردانده می‌شود تا بشود تست کرد
      this.log.warn(`حالت تست — کد ${phone}: ${code}`);
      return { test: true };
    }

    const template = (process.env.SMS_TEMPLATE ?? '').trim();
    const sender = (process.env.SMS_SENDER ?? '').trim();
    const url = template
      ? `https://api.kavenegar.com/v1/${encodeURIComponent(key)}/verify/lookup.json?receptor=${phone}&token=${code}&template=${encodeURIComponent(template)}`
      : `https://api.kavenegar.com/v1/${encodeURIComponent(key)}/sms/send.json?receptor=${phone}&message=${encodeURIComponent(`کد ورود شما در تاپ هدلایت: ${code}`)}${sender ? `&sender=${encodeURIComponent(sender)}` : ''}`;

    const res = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    const json: any = await res.json().catch(() => ({}));
    if (!res.ok || (json?.return?.status && json.return.status !== 200)) {
      const msg = json?.return?.message ?? `HTTP ${res.status}`;
      this.log.error(`خطای کاوه‌نگار برای ${phone}: ${msg}`);
      throw new BadRequestException('ارسال پیامک ناموفق بود');
    }
    return { test: false };
  }

  async requestOtp(rawPhone: string) {
    const phone = this.normalizePhone(rawPhone);
    if (!phone) throw new BadRequestException('شماره موبایل را درست وارد کنید');

    const cutoff = new Date(Date.now() - 10 * 60_000);
    const [{ c: recent }] = await db
      .select({ c: sql<number>`count(*)::int` })
      .from(otpCodes)
      .where(and(eq(otpCodes.phone, phone), gt(otpCodes.createdAt, cutoff)));

    if (recent >= MAX_SENDS_PER_10MIN) {
      throw new BadRequestException('درخواست‌های زیادی ثبت شد. چند دقیقه صبر کنید');
    }

    // کدهای قبلی همان شماره باطل می‌شوند
    await db.update(otpCodes).set({ used: true }).where(and(eq(otpCodes.phone, phone), eq(otpCodes.used, false)));

    const code = String(randomInt(0, 100_000)).padStart(5, '0');
    await db.insert(otpCodes).values({
      phone,
      codeHash: this.hash(code),
      expiresAt: new Date(Date.now() + OTP_TTL_SEC * 1000),
    });

    const { test } = await this.sendSms(phone, code);
    return { ok: true, phone, test, ...(test ? { code } : {}) };
  }

  async verifyOtp(rawPhone: string, input: string) {
    const phone = this.normalizePhone(rawPhone);
    if (!phone) throw new BadRequestException('شماره موبایل نامعتبر است');

    const fa = '۰۱۲۳۴۵۶۷۸۹';
    const code = input.replace(/[۰-۹]/g, (d) => String(fa.indexOf(d))).replace(/\D/g, '');

    const [row] = await db
      .select()
      .from(otpCodes)
      .where(and(eq(otpCodes.phone, phone), eq(otpCodes.used, false)))
      .orderBy(desc(otpCodes.id))
      .limit(1);

    if (!row) throw new BadRequestException('کدی برای این شماره صادر نشده. دوباره درخواست دهید');
    if (row.expiresAt.getTime() < Date.now()) throw new BadRequestException('کد منقضی شده است');
    if (row.tries >= MAX_TRIES) throw new BadRequestException('تعداد تلاش‌ها زیاد شد. کد جدید بگیرید');

    // افزایش اتمیک: درخواست‌های همزمان نتوانند سقف تلاش را دور بزنند
    await db.update(otpCodes).set({ tries: sql`${otpCodes.tries} + 1` }).where(eq(otpCodes.id, row.id));

    const a = Buffer.from(this.hash(code));
    const b = Buffer.from(row.codeHash);
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      throw new BadRequestException('کد وارد شده درست نیست');
    }

    // فقط یک درخواست می‌تواند کد را مصرف کند
    const consumed = await db
      .update(otpCodes)
      .set({ used: true })
      .where(and(eq(otpCodes.id, row.id), eq(otpCodes.used, false)))
      .returning({ id: otpCodes.id });
    if (!consumed.length) throw new BadRequestException('این کد قبلاً استفاده شده است');

    const [c] = await db
      .insert(customers)
      .values({ phone, lastLogin: new Date() })
      .onConflictDoUpdate({ target: customers.phone, set: { lastLogin: new Date() } })
      .returning();

    // سفارش‌هایی که قبلاً بدون حساب ثبت شده‌اند به این حساب وصل می‌شوند
    await db.update(orders).set({ customerId: c.id }).where(and(eq(orders.phone, phone), isNull(orders.customerId)));

    const token = await this.jwt.signAsync({ sub: c.id, phone }, { expiresIn: '30d' });
    return { ok: true, token, customer: c };
  }

  async profile(customerId: number) {
    const [c] = await db.select().from(customers).where(eq(customers.id, customerId)).limit(1);
    return c ?? null;
  }

  async updateProfile(customerId: number, data: { name?: string; city?: string; postal?: string; address?: string }) {
    if (Object.keys(data).length) await db.update(customers).set(data).where(eq(customers.id, customerId));
    return this.profile(customerId);
  }
}
