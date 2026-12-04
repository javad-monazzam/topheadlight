import { Injectable, NotFoundException } from '@nestjs/common';
import { db, products, cars, bases, series, eq, and, or, asc, inArray, sql } from '@th/db';

@Injectable()
export class CatalogService {
  /* ---------- محصولات ---------- */

  async listProducts(opts: { kind?: 'HEADLIGHT' | 'ACCESSORY'; base?: string; series?: string } = {}) {
    const where = [eq(products.active, true)];
    if (opts.kind) where.push(eq(products.kind, opts.kind));

    if (opts.base) {
      const [b] = await db.select().from(bases).where(eq(bases.slug, opts.base.toLowerCase())).limit(1);
      if (!b) return [];
      where.push(eq(products.baseId, b.id));
    }
    if (opts.series) {
      const [s] = await db.select().from(series).where(eq(series.slug, opts.series.toLowerCase())).limit(1);
      if (!s) return [];
      where.push(eq(products.seriesId, s.id));
    }

    return db
      .select({
        id: products.id,
        slug: products.slug,
        name: products.name,
        kind: products.kind,
        note: products.note,
        kelvin: products.kelvin,
        lumen: products.lumen,
        watt: products.watt,
        price: products.price,
        oldPrice: products.oldPrice,
        stock: products.stock,
        image: products.image,
        imageAlt: products.imageAlt,
        seriesName: series.name,
        seriesSlug: series.slug,
        baseCode: bases.code,
        baseSlug: bases.slug,
      })
      .from(products)
      .leftJoin(series, eq(products.seriesId, series.id))
      .leftJoin(bases, eq(products.baseId, bases.id))
      // ناموجودها ته لیست، ولی حذف نمی‌شوند: صفحه‌شان رتبه دارد
      .where(and(...where))
      .orderBy(sql`${products.stock} < 1`, asc(products.id));
  }

  async getProduct(slug: string) {
    const [row] = await db
      .select({
        p: products,
        seriesName: series.name,
        seriesSlug: series.slug,
        baseCode: bases.code,
        baseSlug: bases.slug,
      })
      .from(products)
      .leftJoin(series, eq(products.seriesId, series.id))
      .leftJoin(bases, eq(products.baseId, bases.id))
      .where(and(eq(products.slug, slug), eq(products.active, true)))
      .limit(1);

    if (!row) throw new NotFoundException('کالا پیدا نشد');

    // خودروهایی که این پایه را دارند — پیوند داخلی که برای سئو ارزش دارد
    const fits = row.p.baseId ? await this.carsWithBase(row.p.baseId) : [];

    return { ...row.p, series: row.seriesName, seriesSlug: row.seriesSlug, base: row.baseCode, baseSlug: row.baseSlug, fits };
  }

  private carsWithBase(baseId: number) {
    return db
      .select({ slug: cars.slug, name: cars.name })
      .from(cars)
      .where(
        and(
          eq(cars.active, true),
          or(eq(cars.lowBaseId, baseId), eq(cars.highBaseId, baseId), eq(cars.fogBaseId, baseId)),
        ),
      );
  }

  /* ---------- خودروها ---------- */

  async listCars() {
    const [rows, allBases] = await Promise.all([
      db.select().from(cars).where(eq(cars.active, true)).orderBy(asc(cars.id)),
      db.select({ id: bases.id, code: bases.code }).from(bases),
    ]);
    // یک کوئری برای همه‌ی پایه‌ها، به‌جای سه کوئری برای هر خودرو
    const code = new Map(allBases.map((b) => [b.id, b.code]));
    return rows.map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      reflector: c.reflector,
      bases: [
        ...new Set(
          [c.lowBaseId, c.highBaseId, c.fogBaseId]
            .filter((i): i is number => !!i)
            .map((i) => code.get(i))
            .filter((x): x is string => !!x),
        ),
      ],
    }));
  }

  async getCar(slug: string) {
    const [c] = await db.select().from(cars).where(and(eq(cars.slug, slug), eq(cars.active, true))).limit(1);
    if (!c) throw new NotFoundException('خودرو پیدا نشد');

    const ids = [c.lowBaseId, c.highBaseId, c.fogBaseId].filter((i): i is number => !!i);
    const rows = ids.length ? await db.select().from(bases).where(inArray(bases.id, ids)) : [];
    const pick = (id: number | null) => (id ? rows.find((b) => b.id === id) ?? null : null);

    // هدلایت سازگار = هر محصولی که پایه‌اش با یکی از سه پایه‌ی خودرو بخواند
    const slugs = new Set(rows.map((b) => b.slug));
    const fit = ids.length
      ? (await this.listProducts({ kind: 'HEADLIGHT' })).filter((p) => p.baseSlug && slugs.has(p.baseSlug))
      : [];

    return { ...c, low: pick(c.lowBaseId), high: pick(c.highBaseId), fog: pick(c.fogBaseId), products: fit };
  }

  /* ---------- دسته‌ها ---------- */

  listBases() {
    return db.select().from(bases).orderBy(asc(bases.order));
  }

  async getBase(slug: string) {
    const [b] = await db.select().from(bases).where(eq(bases.slug, slug.toLowerCase())).limit(1);
    if (!b) throw new NotFoundException('پایه پیدا نشد');
    const [prods, carsWith] = await Promise.all([
      this.listProducts({ kind: 'HEADLIGHT', base: slug }),
      this.carsWithBase(b.id),
    ]);
    return { ...b, products: prods, cars: carsWith };
  }

  listSeries() {
    return db.select().from(series).orderBy(asc(series.order));
  }

  async getSeries(slug: string) {
    const [s] = await db.select().from(series).where(eq(series.slug, slug.toLowerCase())).limit(1);
    if (!s) throw new NotFoundException('سری پیدا نشد');
    return { ...s, products: await this.listProducts({ kind: 'HEADLIGHT', series: slug }) };
  }

  /** همه‌ی آدرس‌ها برای sitemap */
  async allUrls() {
    const [c, b, s, p] = await Promise.all([
      db.select({ slug: cars.slug }).from(cars).where(eq(cars.active, true)),
      db.select({ slug: bases.slug }).from(bases),
      db.select({ slug: series.slug }).from(series),
      db.select({ slug: products.slug, stock: products.stock, updatedAt: products.updatedAt, image: products.image }).from(products).where(eq(products.active, true)),
    ]);
    return { cars: c, bases: b, series: s, products: p };
  }
}
