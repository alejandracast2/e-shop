import { Body, Controller, Delete, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { Roles } from '../../auth/roles.decorator';
import { RolesGuard } from '../../auth/roles.guard';
import { CustomersService } from './customers.service';
import { SavedAddressDto } from './dto/address.dto';

@Controller('storefront/addresses')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('customer')
export class AddressesController {
  constructor(private readonly customers: CustomersService) {}

  @Post()
  create(@Body() dto: SavedAddressDto) {
    return this.customers.changeAddress({ action: 'save', dto });
  }

  @Patch(':id')
  edit(@Param('id', ParseUUIDPipe) id: string, @Body() dto: SavedAddressDto) {
    return this.customers.changeAddress({ action: 'save', id, dto });
  }

  @Patch(':id/default')
  makeDefault(@Param('id', ParseUUIDPipe) id: string) {
    return this.customers.changeAddress({ action: 'default', id });
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.customers.changeAddress({ action: 'remove', id });
  }
}
