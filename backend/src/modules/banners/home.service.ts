import { BadRequestException, Injectable } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { DataSource, In } from 'typeorm';
import { Product } from '../catalog/entities/product.entity';
import { RequestContextService } from '../tenancy/request-context.service';
import { StoreSettings } from '../tenancy/entities/store-settings.entity';
import { BannerImage } from './entities/banner-image.entity';
import { HomeDto, sections } from './dto/home.dto';

@Injectable()
export class HomeService {
  constructor(private db: DataSource, private context: RequestContextService) {}

  private scope() {
    const { storeId, tenantId } = this.context;
    if (!storeId || !tenantId) throw new BadRequestException('Falta seleccionar la tienda.');
    return { storeId, tenantId };
  }

  async read() {
    const { storeId } = this.scope();
    const settings = await this.db.getRepository(StoreSettings).findOneBy({ storeId });
    const raw = settings?.brandingJson?.home;
    const data = raw && typeof raw === 'object' && !Array.isArray(raw)
      ? plainToInstance(HomeDto, raw) : null;
    const home = data && !validateSync(data, { whitelist: true }).length ? data : null;
    return {
      order: [...new Set([...(home?.order ?? []), ...sections])].filter(key => key !== 'contact').concat('contact'),
      hidden: home?.hidden ?? [],
      featured: home?.featured ?? [],
      pick: home?.pick ?? '',
      brands: home?.brands ?? [],
    };
  }

  async save(dto: HomeDto) {
    const scope = this.scope();
    const ids = [...new Set([...dto.featured, dto.pick].filter(Boolean))];
    const logos = [...new Set(dto.brands.map(b => b.logo.split('/').pop()!).filter(Boolean))];
    const products = await this.db.getRepository(Product).find({
      where: { ...scope, status: 'active' }, select: { id: true, brand: true },
    });
    if (ids.some(id => !products.some(p => p.id === id)) ||
        dto.brands.some(b => !products.some(p => p.brand === b.name))) {
      throw new BadRequestException('Selecciona productos y marcas activos de la tienda.');
    }
    if (logos.length && await this.db.getRepository(BannerImage).countBy({
      storeId: scope.storeId, id: In(logos),
    }) !== logos.length) throw new BadRequestException('Logo de otra tienda o inexistente.');

    // Actualiza solo la portada, sin sobrescribir los colores ni el logo de la tienda.
    await this.db.query(`
      INSERT INTO store_settings ("storeId", "brandingJson")
      VALUES ($1, jsonb_build_object('home', $2::jsonb))
      ON CONFLICT ("storeId") DO UPDATE SET
        "brandingJson" = COALESCE(store_settings."brandingJson", '{}'::jsonb) || EXCLUDED."brandingJson",
        "updatedAt" = NOW()
    `, [scope.storeId, JSON.stringify(dto)]);
    return this.read();
  }
}
