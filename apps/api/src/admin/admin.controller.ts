import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { AdminService } from './admin.service';
import { AdminGuard } from './admin.guard';
import { CreateCustomerDto, CustomerPatchDto, CustomersQuery, LoginDto, OrderStatusDto, OrdersQuery, PasswordDto, ProductPatchDto, SettingsDto } from './admin.dto';

@Controller('admin')
export class AdminController {
  constructor(private readonly svc: AdminService) {}

  @Post('login')
  login(@Body() dto: LoginDto, @Req() req: Request) {
    // پشت nginx، IP واقعی در X-Real-IP است
    const ip = (req.headers['x-real-ip'] as string | undefined) ?? req.ip ?? 'unknown';
    return this.svc.login(dto.username, dto.password, ip);
  }

  @UseGuards(AdminGuard)
  @Get('me')
  me(@Req() req: Request) { return this.svc.me((req as any).adminId); }

  @UseGuards(AdminGuard)
  @Post('password')
  password(@Req() req: Request, @Body() dto: PasswordDto) {
    return this.svc.changePassword((req as any).adminId, dto.current, dto.next);
  }

  @UseGuards(AdminGuard)
  @Get('stats')
  stats() { return this.svc.stats(); }

  @UseGuards(AdminGuard)
  @Get('orders')
  orders(@Query() q: OrdersQuery) { return this.svc.listOrders(q); }

  @UseGuards(AdminGuard)
  @Get('orders/:id')
  order(@Param('id', ParseIntPipe) id: number) { return this.svc.getOrder(id); }

  @UseGuards(AdminGuard)
  @Patch('orders/:id')
  setStatus(@Param('id', ParseIntPipe) id: number, @Body() dto: OrderStatusDto) {
    return this.svc.setOrderStatus(id, dto.status);
  }

  @UseGuards(AdminGuard)
  @Get('products')
  products() { return this.svc.listProducts(); }

  @UseGuards(AdminGuard)
  @Patch('products/:id')
  updateProduct(@Param('id', ParseIntPipe) id: number, @Body() dto: ProductPatchDto) {
    return this.svc.updateProduct(id, dto);
  }

  @UseGuards(AdminGuard)
  @Get('settings')
  settings() { return this.svc.getSettings(); }

  @UseGuards(AdminGuard)
  @Patch('settings')
  updateSettings(@Body() dto: SettingsDto) { return this.svc.updateSettings(dto.values); }

  @UseGuards(AdminGuard)
  @Get('customers')
  customers(@Query() q: CustomersQuery) { return this.svc.listCustomers(q); }

  @UseGuards(AdminGuard)
  @Post('customers')
  upsertCustomer(@Body() dto: CreateCustomerDto) { return this.svc.upsertCustomer(dto); }

  @UseGuards(AdminGuard)
  @Patch('customers/:id')
  updateCustomer(@Param('id', ParseIntPipe) id: number, @Body() dto: CustomerPatchDto) {
    return this.svc.updateCustomer(id, dto);
  }
}
