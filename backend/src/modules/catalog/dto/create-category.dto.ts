import { Transform } from 'class-transformer';
import { IsInt, IsOptional, IsString, IsUrl, ValidateIf } from 'class-validator';

const normalizeNullableString = ({ value }: { value: unknown }) => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed.length ? trimmed : null;
};

export class CreateCategoryDto {
  @IsString()
  name: string;

  @IsString()
  slug: string;

  @Transform(normalizeNullableString)
  @IsOptional()
  @IsString()
  parentId?: string | null;

  @Transform(normalizeNullableString)
  @IsOptional()
  @IsString()
  path?: string | null;

  @Transform(normalizeNullableString)
  @IsOptional()
  @ValidateIf((_, value) => typeof value !== 'string' ||
    !/^\/storefront\/banner-images\/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value))
  @IsUrl({ require_protocol: true, require_tld: false })
  imageUrl?: string | null;

  @IsOptional()
  @IsInt()
  position?: number;
}
