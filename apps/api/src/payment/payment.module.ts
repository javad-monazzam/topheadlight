import { Module } from '@nestjs/common';
import { PaymentController } from './payment.controller';
import { PaymentService } from './payment.service';
import { OrdersModule } from '../orders/orders.module';
import { ShopController } from './shop.controller';
import { SettingsService } from '../common/settings.service';

@Module({
  imports: [OrdersModule],
  controllers: [PaymentController, ShopController],
  providers: [PaymentService, SettingsService],
})
export class PaymentModule {}
