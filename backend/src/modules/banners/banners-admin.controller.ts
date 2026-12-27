import { HomeService } from './home.service';
import { HomeDto } from './dto/home.dto';
import { FileInterceptor } from '@nestjs/platform-express';
import { ReorderBannersDto } from './dto/reorder-banners.dto';
import { UploadedFile, UseInterceptors, Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { Roles } from '../../auth/roles.decorator';
import { RolesGuard } from '../../auth/roles.guard';
import { BannersService } from './banners.service';
import { CreateBannerDto } from './dto/create-banner.dto';
import { UpdateBannerDto } from './dto/update-banner.dto';

@Controller('admin/banners')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('tenant_owner', 'store_admin', 'store_staff')
export class BannersAdminController {
  constructor(private readonly bannersService: BannersService, private readonly homeService: HomeService) {}

  @Get('home')
  home() {
    return this.homeService.read();
  }

  @Patch('home')
  saveHome(@Body() dto: HomeDto) {
    return this.homeService.save(dto);
  }


  @Post('images')
  @UseInterceptors(FileInterceptor('image', {
    limits: { files: 1, fileSize: 5 * 1024 * 1024, fields: 0 },
  }))
  upload(@UploadedFile() file?: { buffer: Buffer }) {
    return this.bannersService.upload(file?.buffer);
  }

  @Post('reorder')
  reorder(@Body() dto: ReorderBannersDto) {
    return this.bannersService.reorder(dto.ids);
  }

  @Post()
  create(@Body() dto: CreateBannerDto) {
    return this.bannersService.create(dto);
  }

  @Get()
  list() {
    return this.bannersService.listAdmin();
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateBannerDto) {
    return this.bannersService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.bannersService.remove(id);
  }
}
