import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';

@Injectable()
export class CustomerGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest<Request>();
    const header = req.headers.authorization ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) throw new UnauthorizedException('وارد نشده‌اید');

    try {
      const payload = await this.jwt.verifyAsync<{ sub: number; phone: string }>(token);
      (req as any).customerId = payload.sub;
      (req as any).customerPhone = payload.phone;
      return true;
    } catch {
      throw new UnauthorizedException('نشست منقضی شده است');
    }
  }
}
