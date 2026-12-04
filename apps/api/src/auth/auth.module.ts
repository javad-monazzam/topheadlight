import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { CustomerGuard } from './customer.guard';
import { OptionalCustomerGuard } from './optional-customer.guard';

@Global()
@Module({
  imports: [
    JwtModule.register({
      global: true,
      secret: process.env.JWT_SECRET ?? 'dev-only-change-me',
      signOptions: { expiresIn: '30d' },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, CustomerGuard, OptionalCustomerGuard],
  exports: [AuthService, CustomerGuard, OptionalCustomerGuard, JwtModule],
})
export class AuthModule {}
