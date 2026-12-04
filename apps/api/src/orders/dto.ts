import { Type } from 'class-transformer';
import {
  IsArray, IsEnum, IsInt, IsOptional, IsString, Matches,
  Max, MaxLength, Min, MinLength, ValidateNested, ArrayMinSize,
} from 'class-validator';

export class CartItemDto {
  @IsInt() @Min(1)
  productId!: number;

  @IsInt() @Min(1) @Max(99)
  qty!: number;
}

export class CreateOrderDto {
  @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => CartItemDto)
  items!: CartItemDto[];

  @IsString() @MinLength(3) @MaxLength(120)
  name!: string;

  // شماره موبایل ایران
  @Matches(/^09\d{9}$/, { message: 'شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود' })
  phone!: string;

  @IsString() @MinLength(2) @MaxLength(80)
  city!: string;

  @IsOptional() @IsString() @MaxLength(20)
  postal?: string;

  @IsString() @MinLength(10) @MaxLength(500)
  address!: string;

  @IsOptional() @IsString() @MaxLength(300)
  note?: string;

  @IsEnum(['ZIBAL', 'ZARINPAL', 'CARD'] as const)
  method!: 'ZIBAL' | 'ZARINPAL' | 'CARD';
}

export class PriceCartDto {
  @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => CartItemDto)
  items!: CartItemDto[];
}

export class TrackDto {
  @IsString() @MaxLength(20)
  code!: string;

  @Matches(/^09\d{9}$/)
  phone!: string;
}
