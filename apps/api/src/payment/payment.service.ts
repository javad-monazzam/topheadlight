import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { db, orders, eq } from '@th/db';
import { OrdersService } from '../orders/orders.service';
import { SettingsService } from '../common/settings.service';

export type GatewayKind = 'zibal' | 'zarinpal';

@Injectable()
export class PaymentService {
  private readonly log = new Logger('Payment');

  constructor(
    private readonly ordersSvc: OrdersService,
    private readonly settings: SettingsService,
  ) {}

  /* ---------- تنظیمات زیبال (از پنل ادمین یا .env) ---------- */
  private async zibalConfig(): Promise<{ sandbox: boolean; merchant: string; ready: boolean }> {
    const dbSandbox = await this.settings.get('zibal_sandbox', '');
    const dbMerchant = (await this.settings.get('zibal_merchant', '')).trim();
    const envMerchant = (process.env.ZIBAL_MERCHANT ?? '').trim();
    const envSandbox = (process.env.ZIBAL_SANDBOX ?? 'false').trim() === 'true';

    // اگر در پنل تنظیم نشده بود از .env بخوان
    const sandbox = dbSandbox !== '' ? dbSandbox === '1' : envSandbox;
    const merchant = sandbox ? 'zibal' : dbMerchant || envMerchant;
    return { sandbox, merchant, ready: sandbox || merchant.length > 0 };
  }

  /* ---------- تنظیمات زرین‌پال (پشتیبان) ---------- */
  private get zarinpalMerchant() {
    return (process.env.ZARINPAL_MERCHANT_ID ?? '').trim();
  }
  private get zarinpalSandbox() {
    return (process.env.ZARINPAL_SANDBOX ?? 'true').trim() === 'true';
  }
  private get zarinpalBase() {
    return this.zarinpalSandbox ? 'https://sandbox.zarinpal.com' : 'https://payment.zarinpal.com';
  }
  private get zarinpalReady() {
    return this.zarinpalMerchant.length === 36 && !this.zarinpalMerchant.includes('xxxx');
  }

  /** اولویت با زیبال است؛ اگر تنظیم نشده بود، زرین‌پال بررسی می‌شود */
  async gateway(): Promise<GatewayKind | null> {
    const zibal = await this.zibalConfig();
    if (zibal.ready) return 'zibal';
    if (this.zarinpalReady) return 'zarinpal';
    return null;
  }

  async ready(): Promise<boolean> {
    return (await this.gateway()) !== null;
  }

  async start(orderCode: string, callbackUrl: string) {
    const gw = await this.gateway();
    if (!gw) throw new BadRequestException('درگاه پرداخت هنوز تنظیم نشده است');

    const [order] = await db.select().from(orders).where(eq(orders.code, orderCode)).limit(1);
    if (!order) throw new BadRequestException('سفارش پیدا نشد');
    if (order.status !== 'PENDING') throw new BadRequestException('این سفارش قابل پرداخت نیست');

    if (gw === 'zibal') {
      const zibal = await this.zibalConfig();
      const res = await fetch('https://gateway.zibal.ir/v1/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        // زیبال مبلغ را به ریال می‌گیرد و قیمت‌های ما تومان است
        body: JSON.stringify({
          merchant: zibal.merchant,
          amount: order.total * 10,
          callbackUrl,
          orderId: order.code,
          description: `سفارش ${order.code}`,
          mobile: order.phone,
        }),
        signal: AbortSignal.timeout(20_000),
      });

      const json: any = await res.json().catch(() => ({}));
      if (json?.result !== 100 || !json?.trackId) {
        const msg = json?.message ?? 'پاسخ نامشخص از زیبال';
        this.log.error(`شروع پرداخت زیبال ناموفق (${json?.result}): ${msg}`);
        throw new BadRequestException(`پرداخت آغاز نشد: ${msg}`);
      }

      const trackId = String(json.trackId);
      await db.update(orders).set({ authority: trackId }).where(eq(orders.id, order.id));
      return { url: `https://gateway.zibal.ir/start/${trackId}`, authority: trackId, trackId };
    }

    // زرین‌پال
    const res = await fetch(`${this.zarinpalBase}/pg/v4/payment/request.json`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        merchant_id: this.zarinpalMerchant,
        amount: order.total * 10,
        callback_url: callbackUrl,
        description: `سفارش ${order.code}`,
        metadata: { mobile: order.phone },
      }),
      signal: AbortSignal.timeout(20_000),
    });

    const json: any = await res.json().catch(() => ({}));
    if (json?.data?.code !== 100) {
      const msg = json?.errors?.message ?? 'پاسخ نامشخص از زرین‌پال';
      this.log.error(`شروع پرداخت زرین‌پال ناموفق: ${msg}`);
      throw new BadRequestException(`پرداخت آغاز نشد: ${msg}`);
    }

    const authority: string = json.data.authority;
    await db.update(orders).set({ authority }).where(eq(orders.id, order.id));
    return { url: `${this.zarinpalBase}/pg/StartPay/${authority}`, authority };
  }

  /* ---------- تأیید پرداخت زیبال ---------- */
  async verifyZibal(trackId: string, success: string, _status: string) {
    const [order] = await db.select().from(orders).where(eq(orders.authority, trackId)).limit(1);
    if (!order) throw new BadRequestException('سفارشی برای این تراکنش پیدا نشد');

    if (order.status === 'PAID' || order.status === 'SHIPPED') {
      return { ok: true, order, alreadyVerified: true };
    }

    if (success !== '1') {
      await db.update(orders).set({ status: 'CANCELLED' }).where(eq(orders.id, order.id));
      return { ok: false, order, message: 'پرداخت لغو شد یا ناموفق بود. مبلغی کسر نشده است' };
    }

    const zibal = await this.zibalConfig();
    const res = await fetch('https://gateway.zibal.ir/v1/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        merchant: zibal.merchant,
        trackId: /^\d+$/.test(trackId) ? Number(trackId) : trackId,
      }),
      signal: AbortSignal.timeout(20_000),
    });

    const json: any = await res.json().catch(() => ({}));
    const result = Number(json?.result);

    // ۱۰۰ = تأیید شد، ۲۰۱ = قبلاً تأیید شده بود
    if (result === 100 || result === 201) {
      if (json?.amount !== undefined && Number(json.amount) !== order.total * 10) {
        this.log.error(`مبلغ برگشتی زیبال با سفارش ${order.code} نمی‌خواند`);
        return { ok: false, order, message: 'مبلغ تراکنش با مبلغ سفارش هم‌خوانی ندارد' };
      }
      const refId = String(json?.refNumber ?? trackId);
      const updated = await this.ordersSvc.markPaid(order.id, refId);
      return { ok: true, order: updated, alreadyVerified: result === 201 };
    }

    const message = json?.message ?? 'تأیید تراکنش زیبال ناموفق بود';
    this.log.warn(`تأیید زیبال برای ${order.code} ناموفق (${result}): ${message}`);
    return { ok: false, order, message };
  }

  /* ---------- تأیید پرداخت زرین‌پال ---------- */
  async verifyZarinpal(authority: string, status: string) {
    const [order] = await db.select().from(orders).where(eq(orders.authority, authority)).limit(1);
    if (!order) throw new BadRequestException('سفارشی برای این تراکنش پیدا نشد');

    if (order.status === 'PAID' || order.status === 'SHIPPED') {
      return { ok: true, order, alreadyVerified: true };
    }

    if (status !== 'OK') {
      await db.update(orders).set({ status: 'CANCELLED' }).where(eq(orders.id, order.id));
      return { ok: false, order, message: 'پرداخت لغو شد. مبلغی کسر نشده است' };
    }

    const res = await fetch(`${this.zarinpalBase}/pg/v4/payment/verify.json`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        merchant_id: this.zarinpalMerchant,
        amount: order.total * 10,
        authority,
      }),
      signal: AbortSignal.timeout(20_000),
    });

    const json: any = await res.json().catch(() => ({}));
    const code = json?.data?.code;

    if (code === 100 || code === 101) {
      const updated = await this.ordersSvc.markPaid(order.id, String(json.data.ref_id ?? ''));
      return { ok: true, order: updated, alreadyVerified: code === 101 };
    }

    const message = json?.errors?.message ?? 'تأیید تراکنش ناموفق بود';
    return { ok: false, order, message };
  }
}
