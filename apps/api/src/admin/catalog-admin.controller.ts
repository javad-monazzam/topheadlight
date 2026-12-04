import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put, Query, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { AdminGuard } from './admin.guard';
import { CatalogAdminService } from './catalog-admin.service';
import { CarDto, ProductDto } from './catalog-admin.dto';

@UseGuards(AdminGuard)
@Controller('admin')
export class CatalogAdminController {
  constructor(private readonly svc: CatalogAdminService) {}

  @Get('meta')
  meta() { return this.svc.meta(); }

  @Get('slug')
  slug(@Query('name') name: string) { return this.svc.suggestSlug(name); }

  /* ---------- محصول ---------- */

  @Get('products/:id')
  product(@Param('id', ParseIntPipe) id: number) { return this.svc.getProduct(id); }

  @Post('products')
  create(@Body() dto: ProductDto) { return this.svc.createProduct(dto); }

  @Put('products/:id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: ProductDto) { return this.svc.updateProduct(id, dto); }

  @Post('products/:id/image')
  // سقف حجم در خود multer هم هست تا فایل بزرگ اصلاً در حافظه نماند
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 3 * 1024 * 1024, files: 1 } }))
  image(@Param('id', ParseIntPipe) id: number, @UploadedFile() file?: { buffer: Buffer; size: number }) {
    return this.svc.setImage(id, file);
  }

  @Delete('products/:id/image')
  removeImage(@Param('id', ParseIntPipe) id: number) { return this.svc.removeImage(id); }

  /* ---------- خودرو ---------- */

  @Get('cars')
  cars() { return this.svc.listCars(); }

  @Get('cars/:id')
  car(@Param('id', ParseIntPipe) id: number) { return this.svc.getCar(id); }

  @Post('cars')
  createCar(@Body() dto: CarDto) { return this.svc.createCar(dto); }

  @Put('cars/:id')
  updateCar(@Param('id', ParseIntPipe) id: number, @Body() dto: CarDto) { return this.svc.updateCar(id, dto); }
}
