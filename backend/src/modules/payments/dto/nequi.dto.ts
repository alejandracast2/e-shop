import { IsBoolean, Matches } from 'class-validator';

export class NequiDto {
  @Matches(/^3\d{9}$/)
  nequiNumber: string;

  @Matches(/^3\d{9}$/)
  whatsappNumber: string;

  @IsBoolean()
  isActive: boolean;
}
