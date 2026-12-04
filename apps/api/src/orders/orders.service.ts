import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { db, products, orders, orderItems, customers, eq, and, inArray, desc, sql } from '@th/db';
import { SettingsService } from '../common/settings.service';
import { CreateOrderDto } from './dto';
import { randomBytes } from 'node:crypto';

export interface PricedLine {
  productId: number;
  name: string;
  price: number;
  qty: number;
  sum: number;
}

@Injectable()
export class OrdersService {
  constructor(private readonly settings: SettingsService) {}

  /**
   * قیمت‌گذاری همیشه سمت سرور و از روی دیتابیس.
   * هر قیمتی که از مرورگر بیاید نادیده گرفته می‌شود — وگرنه خریدار
   * می‌تواند کالای شش‌میلیونی را هزار تومان بخرد.
   */
  async priceCart(items: { productId: number; qty: number }[], customerId?: number): Promise<{
    lines: PricedLine[];
    itemsTotal: number;
    discountPercent: number;
    discountAmount: number;
    shipping: number;
    total: number;
  }> {
    if (!items.length) throw new BadRequestException('سبد خرید خالی است');

    const ids = [...new Set(items.map((i) => i.productId))];
    const rows = await db
      .select()
      .from(products)
      .where(and(inArray(products.id, ids), eq(products.active, true)));

    const lines: PricedLine[] = [];
    for (const it of items) {
      const p = rows.find((r) => r.id === it.productId);
      if (!p) throw new BadRequestException('کالایی در سبد پیدا نشد');

      const qty = Math.max(1, Math.min(99, Math.trunc(it.qty)));
      if (qty > p.stock) {
        throw new BadRequestException(`موجودی «${p.name}» کافی نیست (${p.stock} عدد)`);
      }
      lines.push({ productId: p.id, name: p.name, price: p.price, qty, sum: p.price * qty });
    }

    const itemsTotal = lines.reduce((a, l) => a + l.sum, 0);
    let discountPercent = 0;
    if (customerId) {
      const [c] = await db
        .select({ discountPercent: customers.discountPercent })
        .from(customers)
        .where(eq(customers.id, customerId))
        .limit(1);
      discountPercent = Math.max(0, Math.min(100, c?.discountPercent ?? 0));
    }
    const discountAmount = discountPercent > 0 ? Math.round((itemsTotal * discountPercent) / 100) : 0;
    const netItemsTotal = Math.max(0, itemsTotal - discountAmount);
    const shipping = await this.settings.shippingFor(netItemsTotal);
    return {
      lines,
      itemsTotal,
      discountPercent,
      discountAmount,
      shipping,
      total: netItemsTotal + shipping,
    };
  }

  private newCode(): string {
    const d = new Date();
    const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
    return `${ymd}-${randomBytes(2).toString('hex').toUpperCase()}`;
  }

  async create(dto: CreateOrderDto, customerId?: number) {
    const priced = await this.priceCart(dto.items, customerId);

    // سفارش و اقلامش با هم ثبت می‌شوند یا هیچ‌کدام
    const order = await db.transaction(async (tx) => {
      // حساب مشتری را بساز یا پیدا کن تا سفارش به تاریخچه‌اش بچسبد
      let cid = customerId;
      if (!cid) {
        const [c] = await tx
          .insert(customers)
          .values({
            phone: dto.phone,
            name: dto.name,
            city: dto.city,
            postal: dto.postal,
            address: dto.address,
          })
          // دو سفارش همزمان با یک شماره نباید با خطای unique بخورند
          .onConflictDoUpdate({ target: customers.phone, set: { phone: dto.phone } })
          .returning({ id: customers.id });
        cid = c.id;
      }

      const [o] = await tx
        .insert(orders)
        .values({
          code: this.newCode(),
          customerId: cid,
          name: dto.name,
          phone: dto.phone,
          city: dto.city,
          postal: dto.postal ?? null,
          address: dto.address,
          note: dto.note ?? null,
          itemsTotal: priced.itemsTotal,
          discountPercent: priced.discountPercent,
          discountAmount: priced.discountAmount,
          shipping: priced.shipping,
          total: priced.total,
          method: dto.method,
          status: 'PENDING',
        })
        .returning();

      await tx.insert(orderItems).values(
        priced.lines.map((l) => ({
          orderId: o.id,
          productId: l.productId,
          name: l.name,
          price: l.price,
          qty: l.qty,
        })),
      );
      return o;
    });

    return { ...order, items: priced.lines };
  }

  async findByCode(code: string) {
    const [o] = await db.select().from(orders).where(eq(orders.code, code)).limit(1);
    if (!o) throw new NotFoundException('سفارش پیدا نشد');
    const items = await db.select().from(orderItems).where(eq(orderItems.orderId, o.id));
    return { ...o, items };
  }

  /** پیگیری بدون ورود: کد سفارش و موبایل هر دو باید بخوانند */
  async track(code: string, phone: string) {
    const [o] = await db
      .select()
      .from(orders)
      .where(and(eq(orders.code, code), eq(orders.phone, phone)))
      .limit(1);
    // پیام خطا عمداً یکسان است تا نشود فهمید کدام کد سفارش وجود دارد
    if (!o) throw new NotFoundException('سفارشی با این کد و شماره پیدا نشد');
    const items = await db.select().from(orderItems).where(eq(orderItems.orderId, o.id));
    return { ...o, items };
  }

  listForCustomer(customerId: number) {
    return db.select().from(orders).where(eq(orders.customerId, customerId)).orderBy(desc(orders.id));
  }

  markPaid(orderId: number, refId: string) {
    return db.transaction(async (tx) => {
      // قفل ردیف: دو درخواست همزمانِ تأیید، موجودی را دوبار کم نکنند
      const [o] = await tx.select().from(orders).where(eq(orders.id, orderId)).for('update');
      if (!o) throw new NotFoundException('سفارش پیدا نشد');

      // idempotent: اگر کاربر صفحه‌ی بازگشت را رفرش کند، موجودی دوبار کم نشود
      if (o.status === 'PAID' || o.status === 'SHIPPED') return o;

      const [updated] = await tx
        .update(orders)
        .set({ status: 'PAID', refId })
        .where(eq(orders.id, orderId))
        .returning();

      const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, orderId));
      for (const it of items) {
        if (!it.productId) continue;
        await tx
          .update(products)
          .set({ stock: sql`greatest(${products.stock} - ${it.qty}, 0)` })
          .where(eq(products.id, it.productId));
      }
      return updated;
    });
  }

  async setStatus(orderId: number, status: 'PENDING' | 'RECEIPT' | 'PAID' | 'SHIPPED' | 'CANCELLED') {
    const [o] = await db.update(orders).set({ status }).where(eq(orders.id, orderId)).returning();
    return o;
  }
}
