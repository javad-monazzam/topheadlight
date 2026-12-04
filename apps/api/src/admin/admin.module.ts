import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { AdminGuard } from './admin.guard';
import { CatalogAdminController } from './catalog-admin.controller';
import { CatalogAdminService } from './catalog-admin.service';
import { OrdersModule } from '../orders/orders.module';
import { SettingsService } from '../common/settings.service';

@Module({
  imports: [OrdersModule],
  controllers: [AdminController, CatalogAdminController],
  providers: [AdminService, CatalogAdminService, AdminGuard, SettingsService],
})
export class AdminModule {}
