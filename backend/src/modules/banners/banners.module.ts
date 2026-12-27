import { HomeService } from './home.service';
import { BannerImage } from './entities/banner-image.entity';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BannersAdminController } from './banners-admin.controller';
import { BannersStorefrontController } from './banners-storefront.controller';
import { BannersService } from './banners.service';
import { Banner } from './entities/banner.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Banner, BannerImage])],
  controllers: [BannersAdminController, BannersStorefrontController],
  providers: [BannersService, HomeService],
})
export class BannersModule {}
