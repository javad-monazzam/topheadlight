import { Controller, Get } from '@nestjs/common';
import { SettingsService } from '../common/settings.service';
import { PaymentService } from './payment.service';

/** اطلاعات عمومی فروشگاه برای صفحه‌ی پرداخت و فوتر — فقط کلیدهای بی‌خطر */
@Controller('shop')
export class ShopController {
  constructor(private readonly settings: SettingsService, private readonly payment: PaymentService) {}

  @Get()
  async info() {
    const s = await this.settings.all();
    const onlineEnabled = (s.zibal_on ?? s.zarinpal_on) === '1';
    const gw = await this.payment.gateway();
    const online = onlineEnabled && gw !== null;
    const card = s.card_on === '1' && !!s.card;
    return {
      name: s.shop_name ?? '',
      phone: s.phone ?? '',
      address: s.address ?? '',
      whatsapp: s.whatsapp ?? '',
      shipping: Number(s.shipping ?? 0),
      freeOver: Number(s.free_over ?? 0),
      enamad: s.enamad_code ?? '',
      methods: {
        online,
        zibal: online && gw === 'zibal',
        zarinpal: online && gw === 'zarinpal',
        card,
      },
      // شماره کارت فقط وقتی کارت‌به‌کارت فعال است
      card: card ? { number: s.card, owner: s.card_owner ?? '', bank: s.bank ?? '' } : null,
    };
  }
}
