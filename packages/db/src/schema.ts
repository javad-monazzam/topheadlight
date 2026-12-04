import { pgTable, serial, integer, text, boolean, timestamp, index } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

const ts = (name: string) => timestamp(name, { withTimezone: true });

/* ---------- سری محصول: کن‌باس، بای‌لد لنزدار، مینی، سه‌حالته ---------- */
export const series = pgTable('series', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(), // canbus
  name: text('name').notNull(), // کن‌باس
  intro: text('intro'), // متن سئوی صفحه دسته
  order: integer('order').notNull().default(0),
});

/* ---------- پایه لامپ ---------- */
export const bases = pgTable('bases', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(), // h4
  code: text('code').notNull().unique(), // H4
  altCode: text('alt_code'), // 472
  usage: text('usage'), // نور بالا و پایین یکپارچه
  intro: text('intro'),
  order: integer('order').notNull().default(0),
});

/* ---------- خودرو — پرارزش‌ترین صفحه از نظر قصد خرید ---------- */
export const cars = pgTable('cars', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(), // peugeot-206
  name: text('name').notNull(), // پژو ۲۰۶
  body: text('body'), // متن یکتا؛ بدون آن صفحه رتبه نمی‌گیرد
  seoTitle: text('seo_title'), // خالی = عنوان خودکار
  seoDesc: text('seo_desc'), // خالی = توضیح خودکار
  reflector: boolean('reflector').notNull().default(true),
  active: boolean('active').notNull().default(true),
  lowBaseId: integer('low_base_id').references(() => bases.id),
  highBaseId: integer('high_base_id').references(() => bases.id),
  fogBaseId: integer('fog_base_id').references(() => bases.id),
  createdAt: ts('created_at').defaultNow(),
});

/* ---------- محصول ---------- */
export const products = pgTable(
  'products',
  {
    id: serial('id').primaryKey(),
    slug: text('slug').notNull().unique(), // نامک انگلیسی
    name: text('name').notNull(),
    kind: text('kind', { enum: ['HEADLIGHT', 'ACCESSORY'] }).notNull().default('HEADLIGHT'),
    note: text('note'),
    body: text('body'),
    seoTitle: text('seo_title'),
    seoDesc: text('seo_desc'),
    imageAlt: text('image_alt'),
    kelvin: integer('kelvin'),
    lumen: integer('lumen'),
    watt: integer('watt'),
    price: integer('price').notNull(), // تومان
    oldPrice: integer('old_price'),
    stock: integer('stock').notNull().default(0),
    image: text('image'),
    updatedAt: ts('updated_at').defaultNow(),
    active: boolean('active').notNull().default(true),
    seriesId: integer('series_id').references(() => series.id),
    baseId: integer('base_id').references(() => bases.id),
    createdAt: ts('created_at').defaultNow(),
  },
  (t) => [index('products_kind_active').on(t.kind, t.active), index('products_base').on(t.baseId)],
);

/* ---------- مشتری ---------- */
export const customers = pgTable('customers', {
  id: serial('id').primaryKey(),
  phone: text('phone').notNull().unique(), // 09xxxxxxxxx
  name: text('name'),
  city: text('city'),
  postal: text('postal'),
  address: text('address'),
  discountPercent: integer('discount_percent').notNull().default(0),
  createdAt: ts('created_at').defaultNow(),
  lastLogin: ts('last_login'),
});

/* ---------- کد ورود: هش ذخیره می‌شود، نه خودِ کد ---------- */
export const otpCodes = pgTable(
  'otp_codes',
  {
    id: serial('id').primaryKey(),
    phone: text('phone').notNull(),
    codeHash: text('code_hash').notNull(),
    expiresAt: ts('expires_at').notNull(),
    tries: integer('tries').notNull().default(0),
    used: boolean('used').notNull().default(false),
    createdAt: ts('created_at').defaultNow(),
  },
  (t) => [index('otp_phone_used').on(t.phone, t.used)],
);

/* ---------- سفارش ---------- */
export const orders = pgTable(
  'orders',
  {
    id: serial('id').primaryKey(),
    code: text('code').notNull().unique(), // 261107-A8A7
    customerId: integer('customer_id').references(() => customers.id),
    name: text('name').notNull(),
    phone: text('phone').notNull(),
    city: text('city').notNull(),
    postal: text('postal'),
    address: text('address').notNull(),
    note: text('note'),
    itemsTotal: integer('items_total').notNull(),
    discountPercent: integer('discount_percent').notNull().default(0),
    discountAmount: integer('discount_amount').notNull().default(0),
    shipping: integer('shipping').notNull(),
    total: integer('total').notNull(),
    method: text('method', { enum: ['ZIBAL', 'ZARINPAL', 'CARD'] }).notNull(),
    status: text('status', {
      enum: ['PENDING', 'RECEIPT', 'PAID', 'SHIPPED', 'CANCELLED'],
    })
      .notNull()
      .default('PENDING'),
    authority: text('authority'),
    refId: text('ref_id'),
    receipt: text('receipt'),
    createdAt: ts('created_at').defaultNow(),
  },
  (t) => [index('orders_status').on(t.status), index('orders_phone').on(t.phone)],
);

/** قیمت لحظه‌ی خرید اینجا می‌ماند تا تغییر بعدی قیمت، سفارش قدیمی را عوض نکند */
export const orderItems = pgTable('order_items', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id')
    .notNull()
    .references(() => orders.id, { onDelete: 'cascade' }),
  productId: integer('product_id').references(() => products.id),
  name: text('name').notNull(),
  price: integer('price').notNull(),
  qty: integer('qty').notNull(),
});

export const admins = pgTable('admins', {
  id: serial('id').primaryKey(),
  username: text('username').notNull().unique(),
  password: text('password').notNull(), // bcrypt
  createdAt: ts('created_at').defaultNow(),
});

export const settings = pgTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
});

/* ---------- روابط ---------- */
export const productRelations = relations(products, ({ one, many }) => ({
  series: one(series, { fields: [products.seriesId], references: [series.id] }),
  base: one(bases, { fields: [products.baseId], references: [bases.id] }),
  items: many(orderItems),
}));

export const carRelations = relations(cars, ({ one }) => ({
  lowBase: one(bases, { fields: [cars.lowBaseId], references: [bases.id], relationName: 'low' }),
  highBase: one(bases, { fields: [cars.highBaseId], references: [bases.id], relationName: 'high' }),
  fogBase: one(bases, { fields: [cars.fogBaseId], references: [bases.id], relationName: 'fog' }),
}));

export const orderRelations = relations(orders, ({ one, many }) => ({
  customer: one(customers, { fields: [orders.customerId], references: [customers.id] }),
  items: many(orderItems),
}));

export const orderItemRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
  product: one(products, { fields: [orderItems.productId], references: [products.id] }),
}));

export const customerRelations = relations(customers, ({ many }) => ({ orders: many(orders) }));
export const seriesRelations = relations(series, ({ many }) => ({ products: many(products) }));
export const baseRelations = relations(bases, ({ many }) => ({ products: many(products) }));

/* ---------- تایپ‌ها ---------- */
export type Product = typeof products.$inferSelect;
export type Car = typeof cars.$inferSelect;
export type Base = typeof bases.$inferSelect;
export type Series = typeof series.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type Customer = typeof customers.$inferSelect;
