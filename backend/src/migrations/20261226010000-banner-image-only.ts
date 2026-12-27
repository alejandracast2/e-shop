import { MigrationInterface, QueryRunner } from 'typeorm';

export class BannerImageOnly20261226010000 implements MigrationInterface {
  async up(db: QueryRunner) {
    await db.query('ALTER TABLE banners ADD COLUMN IF NOT EXISTS "imageOnly" boolean NOT NULL DEFAULT false');
  }

  async down(db: QueryRunner) {
    await db.query('ALTER TABLE banners DROP COLUMN "imageOnly"');
  }
}
