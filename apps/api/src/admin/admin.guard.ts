import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';

/** کلید جدا: توکن مشتری هرگز به‌عنوان توکن مدیر پذیرفته نمی‌شود و برعکس */
export const adminSecret = () => `${process.env.JWT_SECRET ?? 'dev-only-change-me'}:admin`;

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest<Request>();
    const header = req.headers.authorization ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) throw new UnauthorizedException('وارد نشده‌اید');
    try {
      const p = await this.jwt.verifyAsync<{ sub: number; role: string }>(token, { secret: adminSecret() });
      if (p.role !== 'admin') throw new Error('not admin');
      (req as any).adminId = p.sub;
      return true;
    } catch {
      throw new UnauthorizedException('نشست مدیر منقضی شده است');
    }
  }
}
