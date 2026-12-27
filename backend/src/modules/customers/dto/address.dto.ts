import { BadRequestException } from '@nestjs/common';
import { IsBoolean, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export class DeliveryAddressDto {
  @IsString()
  @Matches(/\S/)
  @MaxLength(200)
  address1: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  address2?: string;

  @IsString()
  @MaxLength(80)
  city: string;

  @IsString()
  @MaxLength(80)
  state: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  zip?: string;

  @IsString()
  @MaxLength(80)
  country: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  recipient?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  phone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  neighborhood?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  instructions?: string;
}

export class SavedAddressDto extends DeliveryAddressDto {
  @IsString()
  @Matches(/\S/)
  @MaxLength(80)
  label: string;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}

export function validateDelivery(address: DeliveryAddressDto, storeSlug?: string) {
  if (storeSlug !== 'la-cantina') {
    if (!address.zip?.trim()) throw new BadRequestException('El código postal es obligatorio.');
    return;
  }
  if (address.country !== 'Colombia' || address.state !== 'Santander' ||
      !['Bucaramanga', 'Floridablanca'].includes(address.city)) {
    throw new BadRequestException('Solo hacemos entregas en Bucaramanga y Floridablanca, Santander.');
  }
  if (!address.recipient?.trim() || !address.neighborhood?.trim() ||
      !/^(?:\+?57)?\d{10}$/.test(address.phone?.replace(/[\s()-]/g, '') ?? '')) {
    throw new BadRequestException('Indica quién recibe, el barrio y un teléfono de 10 dígitos.');
  }
}
