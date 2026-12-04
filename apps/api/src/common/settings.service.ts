import { Injectable } from '@nestjs/common';
import { db, settings } from '@th/db';

@Injectable()
export class SettingsService {
  // کش مشترک بین همه‌ی نمونه‌ها (هر ماژول نمونه‌ی خودش را می‌سازد)
  private static cache = new Map<string, string>();
  private static loadedAt = 0;

  /** بعد از ذخیره از پنل مدیر، فوراً مقدار تازه خوانده شود */
  invalidate() {
    SettingsService.loadedAt = 0;
  }

  private async load() {
    // تنظیمات کم عوض می‌شوند؛ ۳۰ ثانیه کش کافی است
    if (Date.now() - SettingsService.loadedAt < 30_000 && SettingsService.cache.size) return;
    const rows = await db.select().from(settings);
    SettingsService.cache = new Map(rows.map((r) => [r.key, r.value]));
    SettingsService.loadedAt = Date.now();
  }

  async get(key: string, fallback = ''): Promise<string> {
    await this.load();
    return SettingsService.cache.get(key) ?? fallback;
  }

  async num(key: string, fallback = 0): Promise<number> {
    const v = Number(await this.get(key, String(fallback)));
    return Number.isFinite(v) ? v : fallback;
  }

  async all(): Promise<Record<string, string>> {
    await this.load();
    return Object.fromEntries(SettingsService.cache);
  }

  /** هزینه ارسال: بالای سقف مشخص رایگان */
  async shippingFor(itemsTotal: number): Promise<number> {
    if (itemsTotal <= 0) return 0;
    const free = await this.num('free_over', 2_000_000);
    return free > 0 && itemsTotal >= free ? 0 : this.num('shipping', 90_000);
  }
}
