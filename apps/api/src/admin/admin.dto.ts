import { Type } from 'class-transformer';
import { IsBoolean, IsEnum, IsInt, IsObject, IsOptional, IsString, Max, MaxLength, Min, MinLength, ValidateIf } from 'class-validator';

export const ORDER_STATUSES = ['PENDING', 'RECEIPT', 'PAID', 'SHIPPED', 'CANCELLED'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export class LoginDto {
  @IsString() @MaxLength(60) username!: string;
  @IsString() @MaxLength(200) password!: string;
}

export class PasswordDto {
  @IsString() @MaxLength(200) current!: string;
  @IsString() @MinLength(10, { message: 'رمز جدید حداقل ۱۰ کاراکتر باشد' }) @MaxLength(200) next!: string;
}

export class OrdersQuery {
  @IsOptional() @IsEnum(ORDER_STATUSES) status?: OrderStatus;
  @IsOptional() @IsString() @MaxLength(60) q?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
}

export class OrderStatusDto {
  @IsEnum(ORDER_STATUSES) status!: OrderStatus;
}

export class ProductPatchDto {
  @IsOptional() @IsInt() @Min(0) @Max(2_000_000_000) price?: number;
  @IsOptional() @ValidateIf((_, v) => v !== null) @IsInt() @Min(0) @Max(2_000_000_000) oldPrice?: number | null;
  @IsOptional() @IsInt() @Min(0) @Max(100_000) stock?: number;
  @IsOptional() @IsBoolean() active?: boolean;
}

export class SettingsDto {
  @IsObject() values!: Record<string, string>;
}

export class CustomersQuery {
  @IsOptional() @IsString() @MaxLength(60) q?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
}

export class CreateCustomerDto {
  @IsString() @MaxLength(20) phone!: string;
  @IsOptional() @IsString() @MaxLength(120) name?: string;
  @IsOptional() @IsInt() @Min(0) @Max(100) discountPercent?: number;
}

export class CustomerPatchDto {
  @IsOptional() @IsInt() @Min(0) @Max(100) discountPercent?: number;
  @IsOptional() @ValidateIf((_, v) => v !== null) @IsString() @MaxLength(120) name?: string | null;
  @IsOptional() @ValidateIf((_, v) => v !== null) @IsString() @MaxLength(80) city?: string | null;
  @IsOptional() @ValidateIf((_, v) => v !== null) @IsString() @MaxLength(20) postal?: string | null;
  @IsOptional() @ValidateIf((_, v) => v !== null) @IsString() @MaxLength(500) address?: string | null;
}
