import { HomeService } from './home.service';
import { Controller, Get, Header, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { BannersService } from './banners.service';

@Controller('storefront')
export class BannersStorefrontController {
  constructor(private readonly bannersService: BannersService, private readonly homeService: HomeService) {}

  @Get('home')
  home() {
    return this.homeService.read();
  }


  @Get('banner-images/:id')
  @Header('X-Content-Type-Options', 'nosniff')
  @Header('Cache-Control', 'public, max-age=31536000, immutable')
  image(@Param('id', ParseUUIDPipe) id: string) {
    return this.bannersService.image(id);
  }

  @Post('banners/:id/click')
  click(@Param('id', ParseUUIDPipe) id: string) {
    return this.bannersService.click(id);
  }

  @Get('banners')
  list() {
    return this.bannersService.listStorefront();
  }
}
