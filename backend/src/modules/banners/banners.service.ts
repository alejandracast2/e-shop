import { BannerImage } from './entities/banner-image.entity';
import { StreamableFile, BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { RequestContextService } from '../tenancy/request-context.service';
import { CreateBannerDto } from './dto/create-banner.dto';
import { UpdateBannerDto } from './dto/update-banner.dto';
import { Banner } from './entities/banner.entity';

type StoreContext = {
  tenantId: string;
  storeId: string;
};

@Injectable()
export class BannersService {
  constructor(
    @InjectRepository(Banner)
    private readonly bannerRepository: Repository<Banner>,
    @InjectRepository(BannerImage)
    private readonly images: Repository<BannerImage>,
    private readonly requestContext: RequestContextService,
  ) {}

  async upload(bytes?: Buffer) {
    if (!bytes || bytes.length < 16) throw new BadRequestException('Imagen inválida.');
    const signature = bytes.subarray(0, 8).toString('hex');
    let mime: string;
    if (signature === '89504e470d0a1a0a') mime = 'image/png';
    else if (signature.startsWith('ffd8ff')) mime = 'image/jpeg';
    else if (signature.startsWith('52494646') && bytes.toString('hex', 8, 12) === '57454250') mime = 'image/webp';
    else throw new BadRequestException('Usa un archivo PNG, JPG o WebP.');
    const { storeId } = this.getContext();
    const image = await this.images.save({ storeId, mime, bytes });
    return { url: '/storefront/banner-images/' + image.id };
  }

  async image(id: string) {
    // Las imágenes son públicas y se solicitan con <img>, sin cabeceras de tienda.
    const image = await this.images.findOneBy({ id });
    if (!image) throw new NotFoundException();
    return new StreamableFile(image.bytes, { type: image.mime });
  }

  async reorder(ids: string[]) {
    const scope = this.getContext();
    await this.bannerRepository.manager.transaction(async (manager) => {
      const repo = manager.getRepository(Banner);
      const matches = await repo.countBy({ ...scope, id: In(ids) });
      if (matches !== ids.length) throw new BadRequestException('Lista de banners inválida.');
      for (const [position, id] of ids.entries()) {
        await repo.update({ ...scope, id }, { position });
      }
    });
    return { updated: ids.length };
  }

  async click(id: string) {
    const result = await this.bannerRepository.createQueryBuilder()
      .update(Banner).set({ clicks: () => 'clicks + 1' })
      .where({ id, ...this.getContext(), isActive: true })
      .andWhere('"deletedAt" IS NULL AND "ctaUrl" IS NOT NULL')
      .andWhere('("startsAt" IS NULL OR "startsAt" <= NOW())')
      .andWhere('("endsAt" IS NULL OR "endsAt" > NOW())')
      .execute();
    return { counted: result.affected === 1 };
  }

  async create(dto: CreateBannerDto) {
    const context = this.getContext();
    const banner = this.bannerRepository.create({
      ...this.toEntityValues(dto),
      tenantId: context.tenantId,
      storeId: context.storeId,
    });
    this.validateBanner(banner);
    return this.bannerRepository.save(banner);
  }

  async listAdmin() {
    const context = this.getContext();
    return this.bannerRepository.find({
      where: context,
      order: { position: 'ASC', createdAt: 'DESC' },
    });
  }

  async update(bannerId: string, dto: UpdateBannerDto) {
    const banner = await this.findInCurrentStore(bannerId);
    const changes = this.toEntityValues(dto);
    if (!Object.keys(changes).length) return banner;
    const updated = this.bannerRepository.merge(banner, changes);
    this.validateBanner(updated);
    // Una edición no debe sobrescribir clics registrados en paralelo.
    await this.bannerRepository.update({ id: bannerId, ...this.getContext() }, changes);
    return this.findInCurrentStore(bannerId);
  }

  async remove(bannerId: string) {
    const banner = await this.findInCurrentStore(bannerId);
    await this.bannerRepository.softRemove(banner);
    return { deleted: true };
  }

  async listStorefront() {
    const context = this.getContext();
    const now = new Date();

    return this.bannerRepository
      .createQueryBuilder('banner')
      .select([
        'banner.id', 'banner.title', 'banner.imageOnly', 'banner.subtitle', 'banner.imageUrl',
        'banner.mobileImageUrl', 'banner.ctaLabel', 'banner.ctaUrl', 'banner.altText',
        'banner.placement', 'banner.durationSeconds', 'banner.position',
        'banner.isActive', 'banner.startsAt', 'banner.endsAt',
      ])
      .where('banner.tenantId = :tenantId', { tenantId: context.tenantId })
      .andWhere('banner.storeId = :storeId', { storeId: context.storeId })
      .andWhere('banner.isActive = :isActive', { isActive: true })
      .andWhere('(banner.startsAt IS NULL OR banner.startsAt <= :now)', { now })
      .andWhere('(banner.endsAt IS NULL OR banner.endsAt > :now)', { now })
      .orderBy('banner.position', 'ASC')
      .addOrderBy('banner.createdAt', 'DESC')
      .getMany();
  }

  private async findInCurrentStore(bannerId: string) {
    const context = this.getContext();
    const banner = await this.bannerRepository.findOne({
      where: { id: bannerId, ...context },
    });
    if (!banner) {
      throw new NotFoundException('Banner not found');
    }
    return banner;
  }

  private getContext(): StoreContext {
    const tenantId = this.requestContext.tenantId;
    const storeId = this.requestContext.storeId;
    if (!tenantId || !storeId) {
      throw new BadRequestException('Store context missing');
    }
    return { tenantId, storeId };
  }

  private toEntityValues(dto: CreateBannerDto | UpdateBannerDto): Partial<Banner> {
    const { startsAt, endsAt, ...values } = dto;
    const data: Partial<Banner> = { ...values };

    if (startsAt !== undefined) {
      data.startsAt = startsAt ? new Date(startsAt) : null;
    }
    if (endsAt !== undefined) {
      data.endsAt = endsAt ? new Date(endsAt) : null;
    }

    return data;
  }

  private validateBanner(banner: Pick<Banner, 'imageOnly' | 'ctaLabel' | 'ctaUrl' | 'startsAt' | 'endsAt'>) {
    if (!banner.imageOnly && Boolean(banner.ctaLabel) !== Boolean(banner.ctaUrl)) {
      throw new BadRequestException('CTA label and CTA URL must be provided together');
    }

    if (banner.startsAt && banner.endsAt && banner.endsAt <= banner.startsAt) {
      throw new BadRequestException('Banner end date must be after its start date');
    }
  }
}
