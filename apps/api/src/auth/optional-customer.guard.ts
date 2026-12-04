import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';

/**
 * ورود اختیاری: اگر توکن معتبر مشتری بود، سفارش به حسابش وصل می‌شود؛
 * اگر نبود یا منقضی شده بود، سفارش مهمان ثبت می‌شود — هرگز خطا نمی‌دهد.
 */
@Injectable()
export class OptionalCustomerGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest<Request>();
    const header = req.headers.authorization ?? '';
    if (header.startsWith('Bearer ')) {
      try {
        const p = await this.jwt.verifyAsync<{ sub: number }>(header.slice(7));
        (req as any).customerId = p.sub;
      } catch {}
    }
    return true;
  }
}
