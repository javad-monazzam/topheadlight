import { Controller, Get, Param, Query } from '@nestjs/common';
import { CatalogService } from './catalog.service';

@Controller('catalog')
export class CatalogController {
  constructor(private readonly svc: CatalogService) {}

  @Get('products')
  products(
    @Query('kind') kind?: 'HEADLIGHT' | 'ACCESSORY',
    @Query('base') base?: string,
    @Query('series') series?: string,
  ) {
    return this.svc.listProducts({ kind, base, series });
  }

  @Get('products/:slug')
  product(@Param('slug') slug: string) {
    return this.svc.getProduct(slug);
  }

  @Get('cars')
  cars() { return this.svc.listCars(); }

  @Get('cars/:slug')
  car(@Param('slug') slug: string) { return this.svc.getCar(slug); }

  @Get('bases')
  bases() { return this.svc.listBases(); }

  @Get('bases/:slug')
  base(@Param('slug') slug: string) { return this.svc.getBase(slug); }

  @Get('series')
  series() { return this.svc.listSeries(); }

  @Get('series/:slug')
  oneSeries(@Param('slug') slug: string) { return this.svc.getSeries(slug); }

  @Get('urls')
  urls() { return this.svc.allUrls(); }
}
