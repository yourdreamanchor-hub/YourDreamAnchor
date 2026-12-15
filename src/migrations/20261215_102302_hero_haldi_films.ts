import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_home_hero_films_source" ADD VALUE 'carnival' BEFORE 'upload';
  ALTER TYPE "public"."enum_home_hero_films_source" ADD VALUE 'sunflower' BEFORE 'upload';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "home_hero_films" ALTER COLUMN "source" SET DATA TYPE text;
  ALTER TABLE "home_hero_films" ALTER COLUMN "source" SET DEFAULT 'upload'::text;
  DROP TYPE "public"."enum_home_hero_films_source";
  CREATE TYPE "public"."enum_home_hero_films_source" AS ENUM('wedding', 'sangeet', 'haldi', 'games', 'mehendi', 'sufi', 'upload');
  ALTER TABLE "home_hero_films" ALTER COLUMN "source" SET DEFAULT 'upload'::"public"."enum_home_hero_films_source";
  ALTER TABLE "home_hero_films" ALTER COLUMN "source" SET DATA TYPE "public"."enum_home_hero_films_source" USING "source"::"public"."enum_home_hero_films_source";`)
}
