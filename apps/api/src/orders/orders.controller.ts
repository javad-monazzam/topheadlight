import { Body, Controller, ForbiddenException, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { CreateOrderDto, PriceCartDto, TrackDto } from './dto';
import { CustomerGuard } from '../auth/customer.guard';
import { OptionalCustomerGuard } from '../auth/optional-customer.guard';
import type { Request } from 'express';

@Controller('orders')
export class OrdersController {
  constructor(private readonly svc: OrdersService) {}

  /** قیمت سبد — همیشه از روی دیتابیس، نه از روی چیزی که کلاینت فرستاده */
  @UseGuards(OptionalCustomerGuard)
  @Post('price')
  price(@Body() dto: PriceCartDto, @Req() req: Request) {
    const cid = (req as any).customerId as number | undefined;
    return this.svc.priceCart(dto.items, cid);
  }

  @UseGuards(OptionalCustomerGuard)
  @Post()
  create(@Body() dto: CreateOrderDto, @Req() req: Request) {
    const cid = (req as any).customerId as number | undefined;
    return this.svc.create(dto, cid);
  }

  @Post('track')
  track(@Body() dto: TrackDto) {
    return this.svc.track(dto.code, dto.phone);
  }

  @UseGuards(CustomerGuard)
  @Get('mine')
  mine(@Req() req: Request) {
    return this.svc.listForCustomer((req as any).customerId);
  }

  @UseGuards(CustomerGuard)
  @Get(':code')
  async one(@Param('code') code: string, @Req() req: Request) {
    const o = await this.svc.findByCode(code);
    if (o.customerId !== (req as any).customerId) {
      // داشتن کد سفارش کافی نیست؛ باید صاحبش باشی
      throw new ForbiddenException('دسترسی ندارید');
    }
    return o;
  }
}
