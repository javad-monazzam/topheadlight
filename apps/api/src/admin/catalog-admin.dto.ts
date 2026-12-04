import { Transform } from 'class-transformer';
import { IsBoolean, IsEnum, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength, ValidateIf } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
/** رشته‌ی خالی یعنی «پاک کن» */
const emptyToNull = ({ value }: { value: unknown }) => (typeof value === 'string' && value.trim() === '' ? null : typeof value === 'string' ? value.trim() : value);
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SLUG_MSG = 'نامک فقط حروف کوچک انگلیسی، عدد و خط تیره (-) باشد';

export class ProductDto {
  @Transform(trim) @IsString() @MinLength(3) @MaxLength(160) name!: string;
  @IsOptional() @Transform(emptyToNull) @ValidateIf((_, v) => v !== null) @Matches(SLUG, { message: SLUG_MSG }) @MaxLength(120) slug?: string | null;
  @IsEnum(['HEADLIGHT', 'ACCESSORY'] as const) kind!: 'HEADLIGHT' | 'ACCESSORY';

  @IsInt() @Min(1) @Max(2_000_000_000) price!: number;
  @IsOptional() @ValidateIf((_, v) => v !== null) @IsInt() @Min(0) @Max(2_000_000_000) oldPrice?: number | null;
  @IsInt() @Min(0) @Max(100_000) stock!: number;
  @IsBoolean() active!: boolean;

  @IsOptional() @ValidateIf((_, v) => v !== null) @IsInt() seriesId?: number | null;
  @IsOptional() @ValidateIf((_, v) => v !== null) @IsInt() baseId?: number | null;
  @IsOptional() @ValidateIf((_, v) => v !== null) @IsInt() @Min(1000) @Max(12000) kelvin?: number | null;
  @IsOptional() @ValidateIf((_, v) => v !== null) @IsInt() @Min(0) @Max(100_000) lumen?: number | null;
  @IsOptional() @ValidateIf((_, v) => v !== null) @IsInt() @Min(0) @Max(1000) watt?: number | null;

  @IsOptional() @Transform(emptyToNull) @ValidateIf((_, v) => v !== null) @IsString() @MaxLength(200) note?: string | null;
  @IsOptional() @Transform(emptyToNull) @ValidateIf((_, v) => v !== null) @IsString() @MaxLength(20_000) body?: string | null;
  @IsOptional() @Transform(emptyToNull) @ValidateIf((_, v) => v !== null) @IsString() @MaxLength(90) seoTitle?: string | null;
  @IsOptional() @Transform(emptyToNull) @ValidateIf((_, v) => v !== null) @IsString() @MaxLength(200) seoDesc?: string | null;
  @IsOptional() @Transform(emptyToNull) @ValidateIf((_, v) => v !== null) @IsString() @MaxLength(160) imageAlt?: string | null;
}

export class CarDto {
  @Transform(trim) @IsString() @MinLength(2) @MaxLength(80) name!: string;
  @IsOptional() @Transform(emptyToNull) @ValidateIf((_, v) => v !== null) @Matches(SLUG, { message: SLUG_MSG }) @MaxLength(80) slug?: string | null;
  @IsBoolean() reflector!: boolean;
  @IsBoolean() active!: boolean;
  @IsOptional() @ValidateIf((_, v) => v !== null) @IsInt() lowBaseId?: number | null;
  @IsOptional() @ValidateIf((_, v) => v !== null) @IsInt() highBaseId?: number | null;
  @IsOptional() @ValidateIf((_, v) => v !== null) @IsInt() fogBaseId?: number | null;
  @IsOptional() @Transform(emptyToNull) @ValidateIf((_, v) => v !== null) @IsString() @MaxLength(20_000) body?: string | null;
  @IsOptional() @Transform(emptyToNull) @ValidateIf((_, v) => v !== null) @IsString() @MaxLength(90) seoTitle?: string | null;
  @IsOptional() @Transform(emptyToNull) @ValidateIf((_, v) => v !== null) @IsString() @MaxLength(200) seoDesc?: string | null;
}
