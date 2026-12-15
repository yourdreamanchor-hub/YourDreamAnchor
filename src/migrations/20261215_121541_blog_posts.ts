import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_posts_category" AS ENUM('haldi', 'sangeet', 'games', 'destination', 'planning');
  CREATE TABLE "posts_blocks_prose" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"content" jsonb NOT NULL,
  	"block_name" varchar
  );
  
  CREATE TABLE "posts_blocks_reels" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"caption" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "posts_blocks_clips_clips" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"reel_id" integer NOT NULL,
  	"start" numeric DEFAULT 0 NOT NULL,
  	"length" numeric DEFAULT 4 NOT NULL
  );
  
  CREATE TABLE "posts_blocks_clips" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"caption" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "posts_blocks_photos" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"caption" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "posts_blocks_review" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"testimonial_id" integer NOT NULL,
  	"block_name" varchar
  );
  
  CREATE TABLE "posts_blocks_pull_quote" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL,
  	"note" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "posts_blocks_tip" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar DEFAULT 'Akshay’s tip' NOT NULL,
  	"body" varchar NOT NULL,
  	"block_name" varchar
  );
  
  CREATE TABLE "posts_blocks_booking" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar NOT NULL,
  	"body" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "posts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"published" boolean DEFAULT false,
  	"published_at" timestamp(3) with time zone NOT NULL,
  	"category" "enum_posts_category" NOT NULL,
  	"excerpt" varchar NOT NULL,
  	"cover_id" integer NOT NULL,
  	"cover_reel_id" integer,
  	"meta_title" varchar,
  	"meta_description" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "posts_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"reels_id" integer,
  	"media_id" integer
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "posts_id" integer;
  ALTER TABLE "posts_blocks_prose" ADD CONSTRAINT "posts_blocks_prose_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "posts_blocks_reels" ADD CONSTRAINT "posts_blocks_reels_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "posts_blocks_clips_clips" ADD CONSTRAINT "posts_blocks_clips_clips_reel_id_reels_id_fk" FOREIGN KEY ("reel_id") REFERENCES "public"."reels"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "posts_blocks_clips_clips" ADD CONSTRAINT "posts_blocks_clips_clips_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."posts_blocks_clips"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "posts_blocks_clips" ADD CONSTRAINT "posts_blocks_clips_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "posts_blocks_photos" ADD CONSTRAINT "posts_blocks_photos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "posts_blocks_review" ADD CONSTRAINT "posts_blocks_review_testimonial_id_testimonials_id_fk" FOREIGN KEY ("testimonial_id") REFERENCES "public"."testimonials"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "posts_blocks_review" ADD CONSTRAINT "posts_blocks_review_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "posts_blocks_pull_quote" ADD CONSTRAINT "posts_blocks_pull_quote_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "posts_blocks_tip" ADD CONSTRAINT "posts_blocks_tip_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "posts_blocks_booking" ADD CONSTRAINT "posts_blocks_booking_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "posts" ADD CONSTRAINT "posts_cover_id_media_id_fk" FOREIGN KEY ("cover_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "posts" ADD CONSTRAINT "posts_cover_reel_id_reels_id_fk" FOREIGN KEY ("cover_reel_id") REFERENCES "public"."reels"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "posts_rels" ADD CONSTRAINT "posts_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "posts_rels" ADD CONSTRAINT "posts_rels_reels_fk" FOREIGN KEY ("reels_id") REFERENCES "public"."reels"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "posts_rels" ADD CONSTRAINT "posts_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "posts_blocks_prose_order_idx" ON "posts_blocks_prose" USING btree ("_order");
  CREATE INDEX "posts_blocks_prose_parent_id_idx" ON "posts_blocks_prose" USING btree ("_parent_id");
  CREATE INDEX "posts_blocks_prose_path_idx" ON "posts_blocks_prose" USING btree ("_path");
  CREATE INDEX "posts_blocks_reels_order_idx" ON "posts_blocks_reels" USING btree ("_order");
  CREATE INDEX "posts_blocks_reels_parent_id_idx" ON "posts_blocks_reels" USING btree ("_parent_id");
  CREATE INDEX "posts_blocks_reels_path_idx" ON "posts_blocks_reels" USING btree ("_path");
  CREATE INDEX "posts_blocks_clips_clips_order_idx" ON "posts_blocks_clips_clips" USING btree ("_order");
  CREATE INDEX "posts_blocks_clips_clips_parent_id_idx" ON "posts_blocks_clips_clips" USING btree ("_parent_id");
  CREATE INDEX "posts_blocks_clips_clips_reel_idx" ON "posts_blocks_clips_clips" USING btree ("reel_id");
  CREATE INDEX "posts_blocks_clips_order_idx" ON "posts_blocks_clips" USING btree ("_order");
  CREATE INDEX "posts_blocks_clips_parent_id_idx" ON "posts_blocks_clips" USING btree ("_parent_id");
  CREATE INDEX "posts_blocks_clips_path_idx" ON "posts_blocks_clips" USING btree ("_path");
  CREATE INDEX "posts_blocks_photos_order_idx" ON "posts_blocks_photos" USING btree ("_order");
  CREATE INDEX "posts_blocks_photos_parent_id_idx" ON "posts_blocks_photos" USING btree ("_parent_id");
  CREATE INDEX "posts_blocks_photos_path_idx" ON "posts_blocks_photos" USING btree ("_path");
  CREATE INDEX "posts_blocks_review_order_idx" ON "posts_blocks_review" USING btree ("_order");
  CREATE INDEX "posts_blocks_review_parent_id_idx" ON "posts_blocks_review" USING btree ("_parent_id");
  CREATE INDEX "posts_blocks_review_path_idx" ON "posts_blocks_review" USING btree ("_path");
  CREATE INDEX "posts_blocks_review_testimonial_idx" ON "posts_blocks_review" USING btree ("testimonial_id");
  CREATE INDEX "posts_blocks_pull_quote_order_idx" ON "posts_blocks_pull_quote" USING btree ("_order");
  CREATE INDEX "posts_blocks_pull_quote_parent_id_idx" ON "posts_blocks_pull_quote" USING btree ("_parent_id");
  CREATE INDEX "posts_blocks_pull_quote_path_idx" ON "posts_blocks_pull_quote" USING btree ("_path");
  CREATE INDEX "posts_blocks_tip_order_idx" ON "posts_blocks_tip" USING btree ("_order");
  CREATE INDEX "posts_blocks_tip_parent_id_idx" ON "posts_blocks_tip" USING btree ("_parent_id");
  CREATE INDEX "posts_blocks_tip_path_idx" ON "posts_blocks_tip" USING btree ("_path");
  CREATE INDEX "posts_blocks_booking_order_idx" ON "posts_blocks_booking" USING btree ("_order");
  CREATE INDEX "posts_blocks_booking_parent_id_idx" ON "posts_blocks_booking" USING btree ("_parent_id");
  CREATE INDEX "posts_blocks_booking_path_idx" ON "posts_blocks_booking" USING btree ("_path");
  CREATE UNIQUE INDEX "posts_slug_idx" ON "posts" USING btree ("slug");
  CREATE INDEX "posts_cover_idx" ON "posts" USING btree ("cover_id");
  CREATE INDEX "posts_cover_reel_idx" ON "posts" USING btree ("cover_reel_id");
  CREATE INDEX "posts_updated_at_idx" ON "posts" USING btree ("updated_at");
  CREATE INDEX "posts_created_at_idx" ON "posts" USING btree ("created_at");
  CREATE INDEX "posts_rels_order_idx" ON "posts_rels" USING btree ("order");
  CREATE INDEX "posts_rels_parent_idx" ON "posts_rels" USING btree ("parent_id");
  CREATE INDEX "posts_rels_path_idx" ON "posts_rels" USING btree ("path");
  CREATE INDEX "posts_rels_reels_id_idx" ON "posts_rels" USING btree ("reels_id");
  CREATE INDEX "posts_rels_media_id_idx" ON "posts_rels" USING btree ("media_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_posts_fk" FOREIGN KEY ("posts_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_posts_id_idx" ON "payload_locked_documents_rels" USING btree ("posts_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "posts_blocks_prose" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "posts_blocks_reels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "posts_blocks_clips_clips" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "posts_blocks_clips" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "posts_blocks_photos" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "posts_blocks_review" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "posts_blocks_pull_quote" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "posts_blocks_tip" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "posts_blocks_booking" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "posts" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "posts_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "posts_blocks_prose" CASCADE;
  DROP TABLE "posts_blocks_reels" CASCADE;
  DROP TABLE "posts_blocks_clips_clips" CASCADE;
  DROP TABLE "posts_blocks_clips" CASCADE;
  DROP TABLE "posts_blocks_photos" CASCADE;
  DROP TABLE "posts_blocks_review" CASCADE;
  DROP TABLE "posts_blocks_pull_quote" CASCADE;
  DROP TABLE "posts_blocks_tip" CASCADE;
  DROP TABLE "posts_blocks_booking" CASCADE;
  DROP TABLE "posts" CASCADE;
  DROP TABLE "posts_rels" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_posts_fk";
  
  DROP INDEX "payload_locked_documents_rels_posts_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "posts_id";
  DROP TYPE "public"."enum_posts_category";`)
}
