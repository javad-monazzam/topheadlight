import { Body, Controller, Get, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { AuthService } from './auth.service';
import { CustomerGuard } from './customer.guard';
import type { Request } from 'express';

class PhoneDto { @IsString() @MaxLength(20) phone!: string; }
class VerifyDto {
  @IsString() @MaxLength(20) phone!: string;
  @IsString() @MaxLength(10) code!: string;
}
class ProfileDto {
  @IsOptional() @IsString() @MaxLength(120) name?: string;
  @IsOptional() @IsString() @MaxLength(80) city?: string;
  @IsOptional() @IsString() @MaxLength(20) postal?: string;
  @IsOptional() @IsString() @MaxLength(500) address?: string;
}

@Controller('auth')
export class AuthController {
  constructor(private readonly svc: AuthService) {}

  @Post('otp/request')
  request(@Body() dto: PhoneDto) { return this.svc.requestOtp(dto.phone); }

  @Post('otp/verify')
  verify(@Body() dto: VerifyDto) { return this.svc.verifyOtp(dto.phone, dto.code); }

  @UseGuards(CustomerGuard)
  @Get('me')
  me(@Req() req: Request) { return this.svc.profile((req as any).customerId); }

  @UseGuards(CustomerGuard)
  @Patch('me')
  update(@Req() req: Request, @Body() dto: ProfileDto) {
    return this.svc.updateProfile((req as any).customerId, dto);
  }
}
