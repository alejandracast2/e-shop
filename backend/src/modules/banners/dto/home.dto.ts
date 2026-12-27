import { Type } from 'class-transformer';
import {
  ArrayMaxSize, ArrayUnique, IsArray, IsIn, IsObject, IsString, IsUUID, Matches,
  MaxLength, ValidateIf, ValidateNested,
} from 'class-validator';

export const sections = [
  'hero', 'benefits', 'categories', 'best', 'featured', 'secondary',
  'offers', 'pick', 'occasions', 'brands', 'recent', 'info', 'faq', 'contact',
];

class BrandDto {
  @IsString()
  @MaxLength(120)
  @Matches(/\S/)
  name: string;

  @Matches(/^(?:|\/storefront\/banner-images\/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})$/i)
  logo: string;
}

export class HomeDto {
  @IsArray()
  @ArrayUnique()
  @IsIn(sections, { each: true })
  order: string[];

  @IsArray()
  @ArrayUnique()
  @IsIn(sections, { each: true })
  hidden: string[];

  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(12)
  @IsUUID('all', { each: true })
  featured: string[];

  @ValidateIf((_, value) => value !== '')
  @IsUUID()
  pick: string;

  @IsArray()
  @ArrayMaxSize(12)
  @ArrayUnique((brand: BrandDto) => brand?.name)
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => BrandDto)
  brands: BrandDto[];
}
