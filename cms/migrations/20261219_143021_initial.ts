import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  CREATE SCHEMA IF NOT EXISTS "indus_cms_preview";
   CREATE TYPE "indus_cms_preview"."enum_users_role" AS ENUM('admin', 'editor');
  CREATE TYPE "indus_cms_preview"."enum_destinations_status" AS ENUM('draft', 'published');
  CREATE TYPE "indus_cms_preview"."enum__destinations_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "indus_cms_preview"."enum_tours_areas" AS ENUM('northern', 'hindukush', 'central', 'southern');
  CREATE TYPE "indus_cms_preview"."enum_tours_themes" AS ENUM('daytrip', 'photogenic', 'trekking', 'wildlife', 'bird', 'horse', 'heritage');
  CREATE TYPE "indus_cms_preview"."enum_tours_status" AS ENUM('draft', 'published');
  CREATE TYPE "indus_cms_preview"."enum__tours_v_version_areas" AS ENUM('northern', 'hindukush', 'central', 'southern');
  CREATE TYPE "indus_cms_preview"."enum__tours_v_version_themes" AS ENUM('daytrip', 'photogenic', 'trekking', 'wildlife', 'bird', 'horse', 'heritage');
  CREATE TYPE "indus_cms_preview"."enum__tours_v_version_status" AS ENUM('draft', 'published');
  CREATE TABLE "indus_cms_preview"."users_sessions" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "created_at" timestamp(3) with time zone,
    "expires_at" timestamp(3) with time zone NOT NULL
  );

  CREATE TABLE "indus_cms_preview"."users" (
    "id" serial PRIMARY KEY NOT NULL,
    "role" "indus_cms_preview"."enum_users_role" DEFAULT 'editor' NOT NULL,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "email" varchar NOT NULL,
    "reset_password_token" varchar,
    "reset_password_expiration" timestamp(3) with time zone,
    "salt" varchar,
    "hash" varchar,
    "reset_password_requested_at" timestamp(3) with time zone,
    "login_attempts" numeric DEFAULT 0,
    "lock_until" timestamp(3) with time zone
  );

  CREATE TABLE "indus_cms_preview"."destinations" (
    "id" serial PRIMARY KEY NOT NULL,
    "name" varchar,
    "overview" varchar,
    "cover_id" integer,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "_status" "indus_cms_preview"."enum_destinations_status" DEFAULT 'draft'
  );

  CREATE TABLE "indus_cms_preview"."_destinations_v" (
    "id" serial PRIMARY KEY NOT NULL,
    "parent_id" integer,
    "version_name" varchar,
    "version_overview" varchar,
    "version_cover_id" integer,
    "version_updated_at" timestamp(3) with time zone,
    "version_created_at" timestamp(3) with time zone,
    "version__status" "indus_cms_preview"."enum__destinations_v_version_status" DEFAULT 'draft',
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "latest" boolean
  );

  CREATE TABLE "indus_cms_preview"."media" (
    "id" serial PRIMARY KEY NOT NULL,
    "alt" varchar NOT NULL,
    "credit" varchar,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "url" varchar,
    "thumbnail_u_r_l" varchar,
    "filename" varchar,
    "mime_type" varchar,
    "filesize" numeric,
    "width" numeric,
    "height" numeric,
    "focal_x" numeric,
    "focal_y" numeric
  );

  CREATE TABLE "indus_cms_preview"."image_data" (
    "id" serial PRIMARY KEY NOT NULL,
    "media_i_d" numeric NOT NULL,
    "bytes" varchar NOT NULL,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  CREATE TABLE "indus_cms_preview"."tours_areas" (
    "order" integer NOT NULL,
    "parent_id" integer NOT NULL,
    "value" "indus_cms_preview"."enum_tours_areas",
    "id" serial PRIMARY KEY NOT NULL
  );

  CREATE TABLE "indus_cms_preview"."tours_themes" (
    "order" integer NOT NULL,
    "parent_id" integer NOT NULL,
    "value" "indus_cms_preview"."enum_tours_themes",
    "id" serial PRIMARY KEY NOT NULL
  );

  CREATE TABLE "indus_cms_preview"."tours_itinerary" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "period" varchar,
    "description" varchar
  );

  CREATE TABLE "indus_cms_preview"."tours" (
    "id" serial PRIMARY KEY NOT NULL,
    "title" varchar,
    "route" varchar,
    "cover_id" integer,
    "summary" varchar,
    "duration" varchar,
    "season" varchar,
    "difficulty" varchar,
    "inclusions" varchar,
    "seo_title" varchar,
    "seo_description" varchar,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "_status" "indus_cms_preview"."enum_tours_status" DEFAULT 'draft'
  );

  CREATE TABLE "indus_cms_preview"."tours_rels" (
    "id" serial PRIMARY KEY NOT NULL,
    "order" integer,
    "parent_id" integer NOT NULL,
    "path" varchar NOT NULL,
    "destinations_id" integer,
    "media_id" integer
  );

  CREATE TABLE "indus_cms_preview"."_tours_v_version_areas" (
    "order" integer NOT NULL,
    "parent_id" integer NOT NULL,
    "value" "indus_cms_preview"."enum__tours_v_version_areas",
    "id" serial PRIMARY KEY NOT NULL
  );

  CREATE TABLE "indus_cms_preview"."_tours_v_version_themes" (
    "order" integer NOT NULL,
    "parent_id" integer NOT NULL,
    "value" "indus_cms_preview"."enum__tours_v_version_themes",
    "id" serial PRIMARY KEY NOT NULL
  );

  CREATE TABLE "indus_cms_preview"."_tours_v_version_itinerary" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" serial PRIMARY KEY NOT NULL,
    "period" varchar,
    "description" varchar,
    "_uuid" varchar
  );

  CREATE TABLE "indus_cms_preview"."_tours_v" (
    "id" serial PRIMARY KEY NOT NULL,
    "parent_id" integer,
    "version_title" varchar,
    "version_route" varchar,
    "version_cover_id" integer,
    "version_summary" varchar,
    "version_duration" varchar,
    "version_season" varchar,
    "version_difficulty" varchar,
    "version_inclusions" varchar,
    "version_seo_title" varchar,
    "version_seo_description" varchar,
    "version_updated_at" timestamp(3) with time zone,
    "version_created_at" timestamp(3) with time zone,
    "version__status" "indus_cms_preview"."enum__tours_v_version_status" DEFAULT 'draft',
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "latest" boolean
  );

  CREATE TABLE "indus_cms_preview"."_tours_v_rels" (
    "id" serial PRIMARY KEY NOT NULL,
    "order" integer,
    "parent_id" integer NOT NULL,
    "path" varchar NOT NULL,
    "destinations_id" integer,
    "media_id" integer
  );

  CREATE TABLE "indus_cms_preview"."payload_kv" (
    "id" serial PRIMARY KEY NOT NULL,
    "key" varchar NOT NULL,
    "data" jsonb NOT NULL
  );

  CREATE TABLE "indus_cms_preview"."payload_locked_documents" (
    "id" serial PRIMARY KEY NOT NULL,
    "global_slug" varchar,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  CREATE TABLE "indus_cms_preview"."payload_locked_documents_rels" (
    "id" serial PRIMARY KEY NOT NULL,
    "order" integer,
    "parent_id" integer NOT NULL,
    "path" varchar NOT NULL,
    "users_id" integer,
    "destinations_id" integer,
    "media_id" integer,
    "image_data_id" integer,
    "tours_id" integer
  );

  CREATE TABLE "indus_cms_preview"."payload_preferences" (
    "id" serial PRIMARY KEY NOT NULL,
    "key" varchar,
    "value" jsonb,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  CREATE TABLE "indus_cms_preview"."payload_preferences_rels" (
    "id" serial PRIMARY KEY NOT NULL,
    "order" integer,
    "parent_id" integer NOT NULL,
    "path" varchar NOT NULL,
    "users_id" integer
  );

  CREATE TABLE "indus_cms_preview"."payload_migrations" (
    "id" serial PRIMARY KEY NOT NULL,
    "name" varchar,
    "batch" numeric,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  CREATE TABLE "indus_cms_preview"."homepage" (
    "id" serial PRIMARY KEY NOT NULL,
    "headline" varchar,
    "intro" varchar,
    "hero_id" integer,
    "updated_at" timestamp(3) with time zone,
    "created_at" timestamp(3) with time zone
  );

  CREATE TABLE "indus_cms_preview"."homepage_rels" (
    "id" serial PRIMARY KEY NOT NULL,
    "order" integer,
    "parent_id" integer NOT NULL,
    "path" varchar NOT NULL,
    "tours_id" integer
  );

  CREATE TABLE "indus_cms_preview"."_homepage_v" (
    "id" serial PRIMARY KEY NOT NULL,
    "version_headline" varchar,
    "version_intro" varchar,
    "version_hero_id" integer,
    "version_updated_at" timestamp(3) with time zone,
    "version_created_at" timestamp(3) with time zone,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  CREATE TABLE "indus_cms_preview"."_homepage_v_rels" (
    "id" serial PRIMARY KEY NOT NULL,
    "order" integer,
    "parent_id" integer NOT NULL,
    "path" varchar NOT NULL,
    "tours_id" integer
  );

  ALTER TABLE "indus_cms_preview"."users_sessions" ADD CONSTRAINT "users_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "indus_cms_preview"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."destinations" ADD CONSTRAINT "destinations_cover_id_media_id_fk" FOREIGN KEY ("cover_id") REFERENCES "indus_cms_preview"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."_destinations_v" ADD CONSTRAINT "_destinations_v_parent_id_destinations_id_fk" FOREIGN KEY ("parent_id") REFERENCES "indus_cms_preview"."destinations"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."_destinations_v" ADD CONSTRAINT "_destinations_v_version_cover_id_media_id_fk" FOREIGN KEY ("version_cover_id") REFERENCES "indus_cms_preview"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."tours_areas" ADD CONSTRAINT "tours_areas_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "indus_cms_preview"."tours"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."tours_themes" ADD CONSTRAINT "tours_themes_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "indus_cms_preview"."tours"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."tours_itinerary" ADD CONSTRAINT "tours_itinerary_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "indus_cms_preview"."tours"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."tours" ADD CONSTRAINT "tours_cover_id_media_id_fk" FOREIGN KEY ("cover_id") REFERENCES "indus_cms_preview"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."tours_rels" ADD CONSTRAINT "tours_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "indus_cms_preview"."tours"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."tours_rels" ADD CONSTRAINT "tours_rels_destinations_fk" FOREIGN KEY ("destinations_id") REFERENCES "indus_cms_preview"."destinations"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."tours_rels" ADD CONSTRAINT "tours_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "indus_cms_preview"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."_tours_v_version_areas" ADD CONSTRAINT "_tours_v_version_areas_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "indus_cms_preview"."_tours_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."_tours_v_version_themes" ADD CONSTRAINT "_tours_v_version_themes_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "indus_cms_preview"."_tours_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."_tours_v_version_itinerary" ADD CONSTRAINT "_tours_v_version_itinerary_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "indus_cms_preview"."_tours_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."_tours_v" ADD CONSTRAINT "_tours_v_parent_id_tours_id_fk" FOREIGN KEY ("parent_id") REFERENCES "indus_cms_preview"."tours"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."_tours_v" ADD CONSTRAINT "_tours_v_version_cover_id_media_id_fk" FOREIGN KEY ("version_cover_id") REFERENCES "indus_cms_preview"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."_tours_v_rels" ADD CONSTRAINT "_tours_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "indus_cms_preview"."_tours_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."_tours_v_rels" ADD CONSTRAINT "_tours_v_rels_destinations_fk" FOREIGN KEY ("destinations_id") REFERENCES "indus_cms_preview"."destinations"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."_tours_v_rels" ADD CONSTRAINT "_tours_v_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "indus_cms_preview"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "indus_cms_preview"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "indus_cms_preview"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_destinations_fk" FOREIGN KEY ("destinations_id") REFERENCES "indus_cms_preview"."destinations"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "indus_cms_preview"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_image_data_fk" FOREIGN KEY ("image_data_id") REFERENCES "indus_cms_preview"."image_data"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_tours_fk" FOREIGN KEY ("tours_id") REFERENCES "indus_cms_preview"."tours"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "indus_cms_preview"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "indus_cms_preview"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."homepage" ADD CONSTRAINT "homepage_hero_id_media_id_fk" FOREIGN KEY ("hero_id") REFERENCES "indus_cms_preview"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."homepage_rels" ADD CONSTRAINT "homepage_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "indus_cms_preview"."homepage"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."homepage_rels" ADD CONSTRAINT "homepage_rels_tours_fk" FOREIGN KEY ("tours_id") REFERENCES "indus_cms_preview"."tours"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."_homepage_v" ADD CONSTRAINT "_homepage_v_version_hero_id_media_id_fk" FOREIGN KEY ("version_hero_id") REFERENCES "indus_cms_preview"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."_homepage_v_rels" ADD CONSTRAINT "_homepage_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "indus_cms_preview"."_homepage_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."_homepage_v_rels" ADD CONSTRAINT "_homepage_v_rels_tours_fk" FOREIGN KEY ("tours_id") REFERENCES "indus_cms_preview"."tours"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "users_sessions_order_idx" ON "indus_cms_preview"."users_sessions" USING btree ("_order");
  CREATE INDEX "users_sessions_parent_id_idx" ON "indus_cms_preview"."users_sessions" USING btree ("_parent_id");
  CREATE INDEX "users_updated_at_idx" ON "indus_cms_preview"."users" USING btree ("updated_at");
  CREATE INDEX "users_created_at_idx" ON "indus_cms_preview"."users" USING btree ("created_at");
  CREATE UNIQUE INDEX "users_email_idx" ON "indus_cms_preview"."users" USING btree ("email");
  CREATE INDEX "destinations_cover_idx" ON "indus_cms_preview"."destinations" USING btree ("cover_id");
  CREATE INDEX "destinations_updated_at_idx" ON "indus_cms_preview"."destinations" USING btree ("updated_at");
  CREATE INDEX "destinations_created_at_idx" ON "indus_cms_preview"."destinations" USING btree ("created_at");
  CREATE INDEX "destinations__status_idx" ON "indus_cms_preview"."destinations" USING btree ("_status");
  CREATE INDEX "_destinations_v_parent_idx" ON "indus_cms_preview"."_destinations_v" USING btree ("parent_id");
  CREATE INDEX "_destinations_v_version_version_cover_idx" ON "indus_cms_preview"."_destinations_v" USING btree ("version_cover_id");
  CREATE INDEX "_destinations_v_version_version_updated_at_idx" ON "indus_cms_preview"."_destinations_v" USING btree ("version_updated_at");
  CREATE INDEX "_destinations_v_version_version_created_at_idx" ON "indus_cms_preview"."_destinations_v" USING btree ("version_created_at");
  CREATE INDEX "_destinations_v_version_version__status_idx" ON "indus_cms_preview"."_destinations_v" USING btree ("version__status");
  CREATE INDEX "_destinations_v_created_at_idx" ON "indus_cms_preview"."_destinations_v" USING btree ("created_at");
  CREATE INDEX "_destinations_v_updated_at_idx" ON "indus_cms_preview"."_destinations_v" USING btree ("updated_at");
  CREATE INDEX "_destinations_v_latest_idx" ON "indus_cms_preview"."_destinations_v" USING btree ("latest");
  CREATE INDEX "media_updated_at_idx" ON "indus_cms_preview"."media" USING btree ("updated_at");
  CREATE INDEX "media_created_at_idx" ON "indus_cms_preview"."media" USING btree ("created_at");
  CREATE UNIQUE INDEX "media_filename_idx" ON "indus_cms_preview"."media" USING btree ("filename");
  CREATE UNIQUE INDEX "image_data_media_i_d_idx" ON "indus_cms_preview"."image_data" USING btree ("media_i_d");
  CREATE INDEX "image_data_updated_at_idx" ON "indus_cms_preview"."image_data" USING btree ("updated_at");
  CREATE INDEX "image_data_created_at_idx" ON "indus_cms_preview"."image_data" USING btree ("created_at");
  CREATE INDEX "tours_areas_order_idx" ON "indus_cms_preview"."tours_areas" USING btree ("order");
  CREATE INDEX "tours_areas_parent_idx" ON "indus_cms_preview"."tours_areas" USING btree ("parent_id");
  CREATE INDEX "tours_themes_order_idx" ON "indus_cms_preview"."tours_themes" USING btree ("order");
  CREATE INDEX "tours_themes_parent_idx" ON "indus_cms_preview"."tours_themes" USING btree ("parent_id");
  CREATE INDEX "tours_itinerary_order_idx" ON "indus_cms_preview"."tours_itinerary" USING btree ("_order");
  CREATE INDEX "tours_itinerary_parent_id_idx" ON "indus_cms_preview"."tours_itinerary" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "tours_route_idx" ON "indus_cms_preview"."tours" USING btree ("route");
  CREATE INDEX "tours_cover_idx" ON "indus_cms_preview"."tours" USING btree ("cover_id");
  CREATE INDEX "tours_updated_at_idx" ON "indus_cms_preview"."tours" USING btree ("updated_at");
  CREATE INDEX "tours_created_at_idx" ON "indus_cms_preview"."tours" USING btree ("created_at");
  CREATE INDEX "tours__status_idx" ON "indus_cms_preview"."tours" USING btree ("_status");
  CREATE INDEX "tours_rels_order_idx" ON "indus_cms_preview"."tours_rels" USING btree ("order");
  CREATE INDEX "tours_rels_parent_idx" ON "indus_cms_preview"."tours_rels" USING btree ("parent_id");
  CREATE INDEX "tours_rels_path_idx" ON "indus_cms_preview"."tours_rels" USING btree ("path");
  CREATE INDEX "tours_rels_destinations_id_idx" ON "indus_cms_preview"."tours_rels" USING btree ("destinations_id");
  CREATE INDEX "tours_rels_media_id_idx" ON "indus_cms_preview"."tours_rels" USING btree ("media_id");
  CREATE INDEX "_tours_v_version_areas_order_idx" ON "indus_cms_preview"."_tours_v_version_areas" USING btree ("order");
  CREATE INDEX "_tours_v_version_areas_parent_idx" ON "indus_cms_preview"."_tours_v_version_areas" USING btree ("parent_id");
  CREATE INDEX "_tours_v_version_themes_order_idx" ON "indus_cms_preview"."_tours_v_version_themes" USING btree ("order");
  CREATE INDEX "_tours_v_version_themes_parent_idx" ON "indus_cms_preview"."_tours_v_version_themes" USING btree ("parent_id");
  CREATE INDEX "_tours_v_version_itinerary_order_idx" ON "indus_cms_preview"."_tours_v_version_itinerary" USING btree ("_order");
  CREATE INDEX "_tours_v_version_itinerary_parent_id_idx" ON "indus_cms_preview"."_tours_v_version_itinerary" USING btree ("_parent_id");
  CREATE INDEX "_tours_v_parent_idx" ON "indus_cms_preview"."_tours_v" USING btree ("parent_id");
  CREATE INDEX "_tours_v_version_version_route_idx" ON "indus_cms_preview"."_tours_v" USING btree ("version_route");
  CREATE INDEX "_tours_v_version_version_cover_idx" ON "indus_cms_preview"."_tours_v" USING btree ("version_cover_id");
  CREATE INDEX "_tours_v_version_version_updated_at_idx" ON "indus_cms_preview"."_tours_v" USING btree ("version_updated_at");
  CREATE INDEX "_tours_v_version_version_created_at_idx" ON "indus_cms_preview"."_tours_v" USING btree ("version_created_at");
  CREATE INDEX "_tours_v_version_version__status_idx" ON "indus_cms_preview"."_tours_v" USING btree ("version__status");
  CREATE INDEX "_tours_v_created_at_idx" ON "indus_cms_preview"."_tours_v" USING btree ("created_at");
  CREATE INDEX "_tours_v_updated_at_idx" ON "indus_cms_preview"."_tours_v" USING btree ("updated_at");
  CREATE INDEX "_tours_v_latest_idx" ON "indus_cms_preview"."_tours_v" USING btree ("latest");
  CREATE INDEX "_tours_v_rels_order_idx" ON "indus_cms_preview"."_tours_v_rels" USING btree ("order");
  CREATE INDEX "_tours_v_rels_parent_idx" ON "indus_cms_preview"."_tours_v_rels" USING btree ("parent_id");
  CREATE INDEX "_tours_v_rels_path_idx" ON "indus_cms_preview"."_tours_v_rels" USING btree ("path");
  CREATE INDEX "_tours_v_rels_destinations_id_idx" ON "indus_cms_preview"."_tours_v_rels" USING btree ("destinations_id");
  CREATE INDEX "_tours_v_rels_media_id_idx" ON "indus_cms_preview"."_tours_v_rels" USING btree ("media_id");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "indus_cms_preview"."payload_kv" USING btree ("key");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "indus_cms_preview"."payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "indus_cms_preview"."payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "indus_cms_preview"."payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "indus_cms_preview"."payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "indus_cms_preview"."payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "indus_cms_preview"."payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_users_id_idx" ON "indus_cms_preview"."payload_locked_documents_rels" USING btree ("users_id");
  CREATE INDEX "payload_locked_documents_rels_destinations_id_idx" ON "indus_cms_preview"."payload_locked_documents_rels" USING btree ("destinations_id");
  CREATE INDEX "payload_locked_documents_rels_media_id_idx" ON "indus_cms_preview"."payload_locked_documents_rels" USING btree ("media_id");
  CREATE INDEX "payload_locked_documents_rels_image_data_id_idx" ON "indus_cms_preview"."payload_locked_documents_rels" USING btree ("image_data_id");
  CREATE INDEX "payload_locked_documents_rels_tours_id_idx" ON "indus_cms_preview"."payload_locked_documents_rels" USING btree ("tours_id");
  CREATE INDEX "payload_preferences_key_idx" ON "indus_cms_preview"."payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "indus_cms_preview"."payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "indus_cms_preview"."payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "indus_cms_preview"."payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "indus_cms_preview"."payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "indus_cms_preview"."payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_users_id_idx" ON "indus_cms_preview"."payload_preferences_rels" USING btree ("users_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "indus_cms_preview"."payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "indus_cms_preview"."payload_migrations" USING btree ("created_at");
  CREATE INDEX "homepage_hero_idx" ON "indus_cms_preview"."homepage" USING btree ("hero_id");
  CREATE INDEX "homepage_rels_order_idx" ON "indus_cms_preview"."homepage_rels" USING btree ("order");
  CREATE INDEX "homepage_rels_parent_idx" ON "indus_cms_preview"."homepage_rels" USING btree ("parent_id");
  CREATE INDEX "homepage_rels_path_idx" ON "indus_cms_preview"."homepage_rels" USING btree ("path");
  CREATE INDEX "homepage_rels_tours_id_idx" ON "indus_cms_preview"."homepage_rels" USING btree ("tours_id");
  CREATE INDEX "_homepage_v_version_version_hero_idx" ON "indus_cms_preview"."_homepage_v" USING btree ("version_hero_id");
  CREATE INDEX "_homepage_v_created_at_idx" ON "indus_cms_preview"."_homepage_v" USING btree ("created_at");
  CREATE INDEX "_homepage_v_updated_at_idx" ON "indus_cms_preview"."_homepage_v" USING btree ("updated_at");
  CREATE INDEX "_homepage_v_rels_order_idx" ON "indus_cms_preview"."_homepage_v_rels" USING btree ("order");
  CREATE INDEX "_homepage_v_rels_parent_idx" ON "indus_cms_preview"."_homepage_v_rels" USING btree ("parent_id");
  CREATE INDEX "_homepage_v_rels_path_idx" ON "indus_cms_preview"."_homepage_v_rels" USING btree ("path");
  CREATE INDEX "_homepage_v_rels_tours_id_idx" ON "indus_cms_preview"."_homepage_v_rels" USING btree ("tours_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "indus_cms_preview"."users_sessions" CASCADE;
  DROP TABLE "indus_cms_preview"."users" CASCADE;
  DROP TABLE "indus_cms_preview"."destinations" CASCADE;
  DROP TABLE "indus_cms_preview"."_destinations_v" CASCADE;
  DROP TABLE "indus_cms_preview"."media" CASCADE;
  DROP TABLE "indus_cms_preview"."image_data" CASCADE;
  DROP TABLE "indus_cms_preview"."tours_areas" CASCADE;
  DROP TABLE "indus_cms_preview"."tours_themes" CASCADE;
  DROP TABLE "indus_cms_preview"."tours_itinerary" CASCADE;
  DROP TABLE "indus_cms_preview"."tours" CASCADE;
  DROP TABLE "indus_cms_preview"."tours_rels" CASCADE;
  DROP TABLE "indus_cms_preview"."_tours_v_version_areas" CASCADE;
  DROP TABLE "indus_cms_preview"."_tours_v_version_themes" CASCADE;
  DROP TABLE "indus_cms_preview"."_tours_v_version_itinerary" CASCADE;
  DROP TABLE "indus_cms_preview"."_tours_v" CASCADE;
  DROP TABLE "indus_cms_preview"."_tours_v_rels" CASCADE;
  DROP TABLE "indus_cms_preview"."payload_kv" CASCADE;
  DROP TABLE "indus_cms_preview"."payload_locked_documents" CASCADE;
  DROP TABLE "indus_cms_preview"."payload_locked_documents_rels" CASCADE;
  DROP TABLE "indus_cms_preview"."payload_preferences" CASCADE;
  DROP TABLE "indus_cms_preview"."payload_preferences_rels" CASCADE;
  DROP TABLE "indus_cms_preview"."payload_migrations" CASCADE;
  DROP TABLE "indus_cms_preview"."homepage" CASCADE;
  DROP TABLE "indus_cms_preview"."homepage_rels" CASCADE;
  DROP TABLE "indus_cms_preview"."_homepage_v" CASCADE;
  DROP TABLE "indus_cms_preview"."_homepage_v_rels" CASCADE;
  DROP TYPE "indus_cms_preview"."enum_users_role";
  DROP TYPE "indus_cms_preview"."enum_destinations_status";
  DROP TYPE "indus_cms_preview"."enum__destinations_v_version_status";
  DROP TYPE "indus_cms_preview"."enum_tours_areas";
  DROP TYPE "indus_cms_preview"."enum_tours_themes";
  DROP TYPE "indus_cms_preview"."enum_tours_status";
  DROP TYPE "indus_cms_preview"."enum__tours_v_version_areas";
  DROP TYPE "indus_cms_preview"."enum__tours_v_version_themes";
  DROP TYPE "indus_cms_preview"."enum__tours_v_version_status";`)
}
