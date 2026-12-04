import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { IsString, MaxLength } from 'class-validator';
import { PaymentService } from './payment.service';

class StartDto {
  @IsString() @MaxLength(20) code!: string;
  @IsString() @MaxLength(300) callbackUrl!: string;
}

@Controller('payment')
export class PaymentController {
  constructor(private readonly svc: PaymentService) {}

  @Get('status')
  async status() {
    const gw = await this.svc.gateway();
    return { ready: gw !== null, gateway: gw };
  }

  @Post('start')
  start(@Body() dto: StartDto) {
    return this.svc.start(dto.code, dto.callbackUrl);
  }

  @Get('verify')
  verify(
    @Query('trackId') trackId?: string,
    @Query('success') success?: string,
    @Query('status') zibalStatus?: string,
    @Query('Authority') authority?: string,
    @Query('Status') status?: string,
  ) {
    if (trackId) return this.svc.verifyZibal(trackId, success ?? '', zibalStatus ?? '');
    return this.svc.verifyZarinpal(authority ?? '', status ?? '');
  }
}
