import { BadRequestException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import {
  db, admins, customers, orders, orderItems, products, series, bases, settings,
  eq, and, or, ilike, desc, asc, sql, count, inArray,
} from '@th/db';
import { OrdersService } from '../orders/orders.service';
import { SettingsService } from '../common/settings.service';
import { adminSecret } from './admin.guard';
import type { CreateCustomerDto, CustomerPatchDto, CustomersQuery, OrderStatus } from './admin.dto';

/** فقط این کلیدها از پنل قابل تغییرند */
export const SETTING_KEYS = [
  'shop_name', 'phone', 'address', 'whatsapp',
  'card', 'card_owner', 'bank',
  'shipping', 'free_over',
  'enamad_code', 'zibal_on', 'zibal_merchant', 'zibal_sandbox', 'zarinpal_on', 'card_on',
] as const;

const PAGE = 30;
// هش ساختگی تا وقتی نام کاربری وجود ندارد هم bcrypt اجرا شود و زمان پاسخ چیزی لو ندهد
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);

@Injectable()
export class AdminService {
  /** تلاش ناموفق ورود به ازای هر IP — جلوی حدس زدن رمز */
  private fails = new Map<string, { n: number; until: number }>();

  constructor(
    private readonly jwt: JwtService,
    private readonly ordersSvc: OrdersService,
    private readonly settingsSvc: SettingsService,
  ) {}

  /* ---------- ورود ---------- */

  async login(username: string, password: string, ip: string) {
    const f = this.fails.get(ip);
    const active = f && f.until > Date.now();
    if (active && f.n >= 5) {
      throw new UnauthorizedException('تلاش ناموفق زیاد بود. ۱۰ دقیقه دیگر دوباره امتحان کنید');
    }

    const [a] = await db.select().from(admins).where(eq(admins.username, username.trim())).limit(1);
    const ok = await bcrypt.compare(password, a?.password ?? DUMMY_HASH);
    if (!a || !ok) {
      this.fails.set(ip, { n: (active ? f.n : 0) + 1, until: Date.now() + 10 * 60_000 });
      throw new UnauthorizedException('نام کاربری یا رمز درست نیست');
    }
    this.fails.delete(ip);

    const token = await this.jwt.signAsync({ sub: a.id, role: 'admin' }, { secret: adminSecret(), expiresIn: '12h' });
    return { token, username: a.username };
  }

  async me(adminId: number) {
    const [a] = await db.select({ id: admins.id, username: admins.username }).from(admins).where(eq(admins.id, adminId)).limit(1);
    if (!a) throw new UnauthorizedException('حساب مدیر پیدا نشد');
    return a;
  }

  async changePassword(adminId: number, current: string, next: string) {
    const [a] = await db.select().from(admins).where(eq(admins.id, adminId)).limit(1);
    if (!a || !(await bcrypt.compare(current, a.password))) throw new BadRequestException('رمز فعلی درست نیست');
    await db.update(admins).set({ password: await bcrypt.hash(next, 10) }).where(eq(admins.id, adminId));
    return { ok: true };
  }

  /* ---------- داشبورد ---------- */

  async stats() {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const [byStatus, [today], [low]] = await Promise.all([
      db.select({ status: orders.status, n: count() }).from(orders).groupBy(orders.status),
      db
        .select({
          n: count(),
          revenue: sql<number>`coalesce(sum(${orders.total}) filter (where ${orders.status} in ('PAID','SHIPPED')), 0)::int`,
        })
        .from(orders)
        .where(sql`${orders.createdAt} >= ${startOfDay.toISOString()}`),
      db.select({ n: count() }).from(products).where(and(eq(products.active, true), sql`${products.stock} <= 2`)),
    ]);

    return {
      byStatus: Object.fromEntries(byStatus.map((r) => [r.status, r.n])),
      todayOrders: today.n,
      todayRevenue: today.revenue,
      lowStock: low.n,
    };
  }

  /* ---------- سفارش‌ها ---------- */

  async listOrders(q: { status?: OrderStatus; q?: string; page?: number }) {
    const where = [];
    if (q.status) where.push(eq(orders.status, q.status));
    const term = q.q?.trim();
    if (term) {
      const like = `%${term.replace(/[%_\\]/g, (c) => `\\${c}`)}%`;
      where.push(or(ilike(orders.code, like), ilike(orders.phone, like), ilike(orders.name, like))!);
    }
    const page = q.page ?? 1;
    const cond = where.length ? and(...where) : undefined;

    const [rows, [{ total }]] = await Promise.all([
      db
        .select({
          id: orders.id, code: orders.code, name: orders.name, phone: orders.phone, city: orders.city,
          total: orders.total, method: orders.method, status: orders.status, createdAt: orders.createdAt,
        })
        .from(orders)
        .where(cond)
        .orderBy(desc(orders.id))
        .limit(PAGE)
        .offset((page - 1) * PAGE),
      db.select({ total: count() }).from(orders).where(cond),
    ]);
    return { rows, total, page, pages: Math.max(1, Math.ceil(total / PAGE)) };
  }

  async getOrder(id: number) {
    const [o] = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
    if (!o) throw new NotFoundException('سفارش پیدا نشد');
    const items = await db.select().from(orderItems).where(eq(orderItems.orderId, id));
    return { ...o, items };
  }

  async setOrderStatus(id: number, status: OrderStatus) {
    const o = await this.getOrder(id);
    if (status === 'PAID' && o.status !== 'PAID' && o.status !== 'SHIPPED') {
      // تأیید دستی کارت‌به‌کارت: همان مسیر پرداخت آنلاین، تا موجودی هم کم شود
      await this.ordersSvc.markPaid(id, o.refId ?? 'manual');
    } else {
      await db.update(orders).set({ status }).where(eq(orders.id, id));
    }
    return this.getOrder(id);
  }

  /* ---------- محصولات ---------- */

  listProducts() {
    return db
      .select({
        id: products.id, slug: products.slug, name: products.name, kind: products.kind,
        price: products.price, oldPrice: products.oldPrice, stock: products.stock, active: products.active,
        series: series.name, base: bases.code,
      })
      .from(products)
      .leftJoin(series, eq(products.seriesId, series.id))
      .leftJoin(bases, eq(products.baseId, bases.id))
      .orderBy(desc(products.kind), asc(products.id)); // اول هدلایت‌ها
  }

  async updateProduct(id: number, patch: { price?: number; oldPrice?: number | null; stock?: number; active?: boolean }) {
    const data: Record<string, unknown> = Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined));
    if (Object.keys(data).length) data.updatedAt = new Date();
    if ('oldPrice' in data && !data.oldPrice) data.oldPrice = null;
    if (Object.keys(data).length <= 1) throw new BadRequestException('چیزی برای تغییر نیست');
    const [p] = await db.update(products).set(data).where(eq(products.id, id)).returning();
    if (!p) throw new NotFoundException('کالا پیدا نشد');
    return p;
  }

  /* ---------- تنظیمات ---------- */

  async getSettings() {
    const rows = await db.select().from(settings).where(inArray(settings.key, [...SETTING_KEYS]));
    const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
    const out = Object.fromEntries(SETTING_KEYS.map((k) => [k, map[k] ?? '']));
    if (!out.zibal_on && out.zarinpal_on) out.zibal_on = out.zarinpal_on;
    if (!map.zibal_sandbox) out.zibal_sandbox = (process.env.ZIBAL_SANDBOX ?? 'false').trim() === 'true' ? '1' : '0';
    return out;
  }

  async updateSettings(values: Record<string, string>) {
    const entries = Object.entries(values).filter(([k]) => (SETTING_KEYS as readonly string[]).includes(k));
    if (!entries.length) throw new BadRequestException('کلید معتبری ارسال نشد');
    for (const [k, v] of entries) {
      if (typeof v !== 'string' || v.length > 500) throw new BadRequestException(`مقدار «${k}» نامعتبر است`);
      if ((k === 'shipping' || k === 'free_over') && !/^\d+$/.test(v)) {
        throw new BadRequestException('هزینه‌ی ارسال و سقف ارسال رایگان باید عدد (تومان) باشند');
      }
    }
    await db.transaction(async (tx) => {
      for (const [key, value] of entries) {
        await tx.insert(settings).values({ key, value }).onConflictDoUpdate({ target: settings.key, set: { value } });
      }
    });
    this.settingsSvc.invalidate();
    return this.getSettings();
  }

  /* ---------- مشتریان و تخفیف اختصاصی ---------- */

  private normalizePhone(raw: string): string | null {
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

  async listCustomers(q: CustomersQuery) {
    const term = q.q?.trim();
    const cond = term
      ? (() => {
          const like = `%${term.replace(/[%_\\]/g, (c) => `\\${c}`)}%`;
          return or(ilike(customers.phone, like), ilike(customers.name, like), ilike(customers.city, like));
        })()
      : undefined;
    const page = q.page ?? 1;

    const [rows, [{ total }]] = await Promise.all([
      db
        .select({
          id: customers.id,
          phone: customers.phone,
          name: customers.name,
          city: customers.city,
          discountPercent: customers.discountPercent,
          createdAt: customers.createdAt,
          lastLogin: customers.lastLogin,
        })
        .from(customers)
        .where(cond)
        .orderBy(desc(customers.discountPercent), desc(customers.id))
        .limit(PAGE)
        .offset((page - 1) * PAGE),
      db.select({ total: count() }).from(customers).where(cond),
    ]);

    const ids = rows.map((r) => r.id);
    const statsRows = ids.length
      ? await db
          .select({
            customerId: orders.customerId,
            orderCount: count(),
            spent: sql<number>`coalesce(sum(${orders.total}) filter (where ${orders.status} in ('PAID','SHIPPED')), 0)::int`,
          })
          .from(orders)
          .where(inArray(orders.customerId, ids))
          .groupBy(orders.customerId)
      : [];
    const statsMap = new Map(statsRows.map((s) => [s.customerId, { orderCount: s.orderCount, spent: s.spent }]));

    return {
      rows: rows.map((r) => ({
        ...r,
        orderCount: statsMap.get(r.id)?.orderCount ?? 0,
        spent: statsMap.get(r.id)?.spent ?? 0,
      })),
      total,
      page,
      pages: Math.max(1, Math.ceil(total / PAGE)),
    };
  }

  async upsertCustomer(dto: CreateCustomerDto) {
    const phone = this.normalizePhone(dto.phone);
    if (!phone) throw new BadRequestException('شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود');
    const discountPercent = Math.max(0, Math.min(100, dto.discountPercent ?? 0));
    const name = dto.name?.trim() || null;

    const [c] = await db
      .insert(customers)
      .values({ phone, name, discountPercent })
      .onConflictDoUpdate({
        target: customers.phone,
        set: {
          discountPercent,
          ...(name !== null ? { name } : {}),
        },
      })
      .returning();

    return c;
  }

  async updateCustomer(id: number, patch: CustomerPatchDto) {
    const data: Record<string, unknown> = Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined));
    if (!Object.keys(data).length) throw new BadRequestException('چیزی برای تغییر نیست');
    const [c] = await db.update(customers).set(data).where(eq(customers.id, id)).returning();
    if (!c) throw new NotFoundException('مشتری پیدا نشد');
    return c;
  }
}
