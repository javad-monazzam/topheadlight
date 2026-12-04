import { Logger, Module, OnModuleInit } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { db, sql } from '@th/db';
import { CatalogModule } from './catalog/catalog.module';
import { OrdersModule } from './orders/orders.module';
import { AuthModule } from './auth/auth.module';
import { PaymentModule } from './payment/payment.module';
import { AdminModule } from './admin/admin.module';
import { SettingsService } from './common/settings.service';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ['../../.env', '.env'] }),
    CatalogModule,
    OrdersModule,
    AuthModule,
    PaymentModule,
    AdminModule,
  ],
  providers: [SettingsService],
  exports: [SettingsService],
})
export class AppModule implements OnModuleInit {
  private readonly log = new Logger('SchemaSync');

  async onModuleInit() {
    // همگام‌سازی ایمن ستون‌های تخفیف کاربری تا در اجرای مستقیم یا داکر خطای ۵۰۰ ندهد
    try {
      await db.execute(sql`ALTER TABLE customers ADD COLUMN IF NOT EXISTS discount_percent integer NOT NULL DEFAULT 0`);
      await db.execute(sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS discount_percent integer NOT NULL DEFAULT 0`);
      await db.execute(sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS discount_amount integer NOT NULL DEFAULT 0`);
    } catch (err) {
      this.log.warn(`همگام‌سازی خودکار اسکیما انجام نشد: ${(err as Error).message}`);
    }
  }
}
