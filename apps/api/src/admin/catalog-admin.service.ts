import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import fs from 'node:fs/promises';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { db, products, cars, bases, series, eq, asc, desc, slugify } from '@th/db';
import { UPLOAD_DIR, sniffImage } from '../common/uploads';
import type { CarDto, ProductDto } from './catalog-admin.dto';

const MAX_IMAGE = 3 * 1024 * 1024;

/** خطای unique پستگرس (نامک تکراری) را به پیام قابل فهم تبدیل می‌کند */
function uniqueGuard(e: unknown, what: string): never {
  const err = e as { code?: string; cause?: { code?: string } };
  if (err?.code === '23505' || err?.cause?.code === '23505') {
    throw new BadRequestException(`این نامک قبلاً برای ${what} دیگری استفاده شده؛ نامک دیگری بنویسید`);
  }
  throw e;
}

@Injectable()
export class CatalogAdminService {
  /* ---------- داده‌ی فرم‌ها ---------- */

  async meta() {
    const [s, b] = await Promise.all([
      db.select({ id: series.id, name: series.name }).from(series).orderBy(asc(series.order)),
      db.select({ id: bases.id, code: bases.code, usage: bases.usage }).from(bases).orderBy(asc(bases.order)),
    ]);
    return { series: s, bases: b };
  }

  suggestSlug(name: string) {
    return { slug: slugify(name ?? '') };
  }

  /* ---------- محصول ---------- */

  async getProduct(id: number) {
    const [p] = await db.select().from(products).where(eq(products.id, id)).limit(1);
    if (!p) throw new NotFoundException('کالا پیدا نشد');
    return p;
  }

  private productValues(dto: ProductDto) {
    const isAcc = dto.kind === 'ACCESSORY';
    return {
      name: dto.name,
      slug: dto.slug || slugify(dto.name),
      kind: dto.kind,
      price: dto.price,
      oldPrice: dto.oldPrice && dto.oldPrice > dto.price ? dto.oldPrice : null,
      stock: dto.stock,
      active: dto.active,
      // مشخصات نوری فقط برای هدلایت معنا دارد
      seriesId: isAcc ? null : dto.seriesId ?? null,
      baseId: dto.baseId ?? null,
      kelvin: isAcc ? null : dto.kelvin ?? null,
      lumen: isAcc ? null : dto.lumen ?? null,
      watt: isAcc ? null : dto.watt ?? null,
      note: dto.note ?? null,
      body: dto.body ?? null,
      seoTitle: dto.seoTitle ?? null,
      seoDesc: dto.seoDesc ?? null,
      imageAlt: dto.imageAlt ?? null,
      updatedAt: new Date(),
    };
  }

  async createProduct(dto: ProductDto) {
    try {
      const [p] = await db.insert(products).values(this.productValues(dto)).returning();
      return p;
    } catch (e) {
      uniqueGuard(e, 'کالای');
    }
  }

  async updateProduct(id: number, dto: ProductDto) {
    const before = await this.getProduct(id);
    try {
      const [p] = await db.update(products).set(this.productValues(dto)).where(eq(products.id, id)).returning();
      return { ...p, previousSlug: before.slug !== p.slug ? before.slug : null };
    } catch (e) {
      uniqueGuard(e, 'کالای');
    }
  }

  async setImage(id: number, file?: { buffer: Buffer; size: number }) {
    if (!file?.buffer?.length) throw new BadRequestException('فایلی ارسال نشد');
    if (file.size > MAX_IMAGE) throw new BadRequestException('حجم عکس حداکثر ۳ مگابایت');
    const ext = sniffImage(file.buffer);
    if (!ext) throw new BadRequestException('فقط عکس JPG، PNG یا WebP');

    const p = await this.getProduct(id);
    const dir = path.join(UPLOAD_DIR, 'products');
    await fs.mkdir(dir, { recursive: true });
    // نام تصادفی: کش یک‌ساله‌ی مرورگر و CDN بدون خطر نسخه‌ی قدیمی
    const name = `${p.slug}-${randomBytes(4).toString('hex')}.${ext}`;
    await fs.writeFile(path.join(dir, name), file.buffer);

    const url = `/uploads/products/${name}`;
    await db.update(products).set({ image: url, updatedAt: new Date() }).where(eq(products.id, id));
    await this.removeFile(p.image);
    return { image: url };
  }

  async removeImage(id: number) {
    const p = await this.getProduct(id);
    await db.update(products).set({ image: null, updatedAt: new Date() }).where(eq(products.id, id));
    await this.removeFile(p.image);
    return { image: null };
  }

  private async removeFile(url: string | null) {
    if (!url?.startsWith('/uploads/products/')) return;
    const file = path.join(UPLOAD_DIR, 'products', path.basename(url));
    await fs.unlink(file).catch(() => {});
  }

  /* ---------- خودرو ---------- */

  listCars() {
    return db
      .select({ id: cars.id, slug: cars.slug, name: cars.name, active: cars.active, hasBody: cars.body, seoTitle: cars.seoTitle })
      .from(cars)
      .orderBy(desc(cars.active), asc(cars.id))
      .then((rows) =>
        rows.map(({ hasBody, ...r }) => ({ ...r, bodyLength: hasBody?.length ?? 0 })),
      );
  }

  async getCar(id: number) {
    const [c] = await db.select().from(cars).where(eq(cars.id, id)).limit(1);
    if (!c) throw new NotFoundException('خودرو پیدا نشد');
    return c;
  }

  private carValues(dto: CarDto) {
    return {
      name: dto.name,
      slug: dto.slug || slugify(dto.name),
      reflector: dto.reflector,
      active: dto.active,
      lowBaseId: dto.lowBaseId ?? null,
      highBaseId: dto.highBaseId ?? null,
      fogBaseId: dto.fogBaseId ?? null,
      body: dto.body ?? null,
      seoTitle: dto.seoTitle ?? null,
      seoDesc: dto.seoDesc ?? null,
    };
  }

  async createCar(dto: CarDto) {
    try {
      const [c] = await db.insert(cars).values(this.carValues(dto)).returning();
      return c;
    } catch (e) {
      uniqueGuard(e, 'خودروی');
    }
  }

  async updateCar(id: number, dto: CarDto) {
    const before = await this.getCar(id);
    try {
      const [c] = await db.update(cars).set(this.carValues(dto)).where(eq(cars.id, id)).returning();
      return { ...c, previousSlug: before.slug !== c.slug ? before.slug : null };
    } catch (e) {
      uniqueGuard(e, 'خودروی');
    }
  }
}
