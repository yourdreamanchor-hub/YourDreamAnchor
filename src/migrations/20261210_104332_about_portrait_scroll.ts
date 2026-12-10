import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings" ALTER COLUMN "base_city" SET DEFAULT 'Your destination, my vibe';
  ALTER TABLE "home" ADD COLUMN "about_portrait_wide_id" integer;
  ALTER TABLE "home" ADD CONSTRAINT "home_about_portrait_wide_id_media_id_fk" FOREIGN KEY ("about_portrait_wide_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "home_about_about_portrait_wide_idx" ON "home" USING btree ("about_portrait_wide_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "home" DROP CONSTRAINT "home_about_portrait_wide_id_media_id_fk";
  
  DROP INDEX "home_about_about_portrait_wide_idx";
  ALTER TABLE "site_settings" ALTER COLUMN "base_city" SET DEFAULT 'Mumbai · Bengaluru · Destination';
  ALTER TABLE "home" DROP COLUMN "about_portrait_wide_id";`)
}
