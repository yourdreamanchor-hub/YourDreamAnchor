import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_reels_category" ADD VALUE 'engagement' BEFORE 'wedding';
  ALTER TYPE "public"."enum_reels_category" ADD VALUE 'sufi' BEFORE 'games';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "reels" ALTER COLUMN "category" SET DATA TYPE text;
  DROP TYPE "public"."enum_reels_category";
  CREATE TYPE "public"."enum_reels_category" AS ENUM('haldi', 'mehendi', 'sangeet', 'wedding', 'reception', 'games', 'corporate', 'other');
  ALTER TABLE "reels" ALTER COLUMN "category" SET DATA TYPE "public"."enum_reels_category" USING "category"::"public"."enum_reels_category";`)
}
