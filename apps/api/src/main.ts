import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { UPLOAD_DIR } from './common/uploads';
import { ValidationPipe, Logger } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // عکس محصولات؛ نام فایل تصادفی است پس کش یک‌ساله امن است
  app.useStaticAssets(UPLOAD_DIR, { prefix: '/uploads', maxAge: '365d', immutable: true, index: false, dotfiles: 'deny' });

  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }),
  );

  // فقط دامنه‌ی خود سایت اجازه دارد — نه هر مبدأیی
  const origins = (process.env.CORS_ORIGINS ?? 'http://localhost:3000')
    .split(',')
    .map((s) => s.trim());
  app.enableCors({ origin: origins, credentials: true });

  const port = Number(process.env.API_PORT ?? 4000);
  await app.listen(port, '0.0.0.0');
  Logger.log(`API روی http://localhost:${port}/api بالا آمد`, 'Bootstrap');
}
bootstrap();
