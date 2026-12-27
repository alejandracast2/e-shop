import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('banner_images')
export class BannerImage {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  storeId: string;

  @Column('varchar')
  mime: string;

  @Column('bytea')
  bytes: Buffer;
}
