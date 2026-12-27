import { MigrationInterface, QueryRunner } from 'typeorm';

export class BannerOptions20261226000000 implements MigrationInterface {
  async up(db: QueryRunner) {
    await db.query(`ALTER TABLE banners
      ADD COLUMN IF NOT EXISTS placement varchar(16) NOT NULL DEFAULT 'main',
      ADD COLUMN IF NOT EXISTS "durationSeconds" integer NOT NULL DEFAULT 6,
      ADD COLUMN IF NOT EXISTS clicks integer NOT NULL DEFAULT 0`);
    await db.query(`CREATE TABLE IF NOT EXISTS banner_images (
      id uuid PRIMARY KEY DEFAULT uuid_generate_v4(), "storeId" uuid NOT NULL,
      mime varchar NOT NULL, bytes bytea NOT NULL)`);
  }
  async down(db: QueryRunner) {
    await db.query('DROP TABLE banner_images');
    await db.query('ALTER TABLE banners DROP COLUMN placement, DROP COLUMN "durationSeconds", DROP COLUMN clicks');
  }
}
