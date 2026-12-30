import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  CREATE TABLE "indus_cms_preview"."submission_limits" (key text primary key, expires timestamptz not null, hits integer not null);
   CREATE TYPE "indus_cms_preview"."enum_enquiries_visitor" AS ENUM('traveller', 'agent');
  CREATE TYPE "indus_cms_preview"."enum_enquiries_delivery" AS ENUM('pending', 'simulated', 'failed', 'sent');
  CREATE TYPE "indus_cms_preview"."enum_enquiries_status" AS ENUM('new', 'contacted', 'qualified', 'converted', 'closed');
  CREATE TYPE "indus_cms_preview"."enum_redirects_code" AS ENUM('301', '302');
  CREATE TYPE "indus_cms_preview"."enum_website_status" AS ENUM('draft', 'published');
  CREATE TYPE "indus_cms_preview"."enum__website_v_version_status" AS ENUM('draft', 'published');
  CREATE TABLE "indus_cms_preview"."destinations_rels" (
    "id" serial PRIMARY KEY NOT NULL,
    "order" integer,
    "parent_id" integer NOT NULL,
    "path" varchar NOT NULL,
    "media_id" integer
  );

  CREATE TABLE "indus_cms_preview"."_destinations_v_rels" (
    "id" serial PRIMARY KEY NOT NULL,
    "order" integer,
    "parent_id" integer NOT NULL,
    "path" varchar NOT NULL,
    "media_id" integer
  );

  CREATE TABLE "indus_cms_preview"."enquiries" (
    "id" serial PRIMARY KEY NOT NULL,
    "request_key" varchar NOT NULL,
    "name" varchar,
    "email" varchar,
    "country" varchar,
    "visitor" "indus_cms_preview"."enum_enquiries_visitor" DEFAULT 'traveller' NOT NULL,
    "tour" varchar,
    "dates" varchar,
    "group_size" numeric,
    "message" varchar,
    "referrer" varchar,
    "campaign" jsonb,
    "delivery" "indus_cms_preview"."enum_enquiries_delivery" DEFAULT 'pending' NOT NULL,
    "status" "indus_cms_preview"."enum_enquiries_status" DEFAULT 'new' NOT NULL,
    "assigned_to_id" integer,
    "notes" varchar,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  CREATE TABLE "indus_cms_preview"."redirects" (
    "id" serial PRIMARY KEY NOT NULL,
    "source" varchar NOT NULL,
    "target" varchar NOT NULL,
    "code" "indus_cms_preview"."enum_redirects_code" DEFAULT '301' NOT NULL,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  CREATE TABLE "indus_cms_preview"."activity" (
    "id" serial PRIMARY KEY NOT NULL,
    "actor" varchar,
    "action" varchar,
    "resource" varchar,
    "record" varchar,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  CREATE TABLE "indus_cms_preview"."website_offices" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "name" varchar,
    "address" varchar,
    "phone" varchar,
    "map" varchar
  );

  CREATE TABLE "indus_cms_preview"."website_networks" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "label" varchar,
    "href" varchar
  );

  CREATE TABLE "indus_cms_preview"."website_navigation" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "label" varchar,
    "href" varchar
  );

  CREATE TABLE "indus_cms_preview"."website_footer" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "label" varchar,
    "href" varchar
  );

  CREATE TABLE "indus_cms_preview"."website_actions" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "label" varchar,
    "href" varchar
  );

  CREATE TABLE "indus_cms_preview"."website_team" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "name" varchar,
    "position" varchar,
    "bio" varchar,
    "portrait_id" integer
  );

  CREATE TABLE "indus_cms_preview"."website_banners" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "heading" varchar,
    "description" varchar,
    "image_id" integer,
    "href" varchar
  );

  CREATE TABLE "indus_cms_preview"."website_sections_buttons" (
    "_order" integer NOT NULL,
    "_parent_id" varchar NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "label" varchar,
    "href" varchar
  );

  CREATE TABLE "indus_cms_preview"."website_sections" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "heading" varchar,
    "body" varchar,
    "image_id" integer
  );

  CREATE TABLE "indus_cms_preview"."website_faqs" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "question" varchar,
    "answer" varchar
  );

  CREATE TABLE "indus_cms_preview"."website_testimonials" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "author" varchar,
    "quote" varchar
  );

  CREATE TABLE "indus_cms_preview"."website_filter_labels" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "key" varchar,
    "label" varchar
  );

  CREATE TABLE "indus_cms_preview"."website_pages" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "path" varchar,
    "seo_title" varchar,
    "seo_description" varchar,
    "canonical" varchar,
    "social_image_id" integer,
    "no_index" boolean
  );

  CREATE TABLE "indus_cms_preview"."website" (
    "id" serial PRIMARY KEY NOT NULL,
    "company" varchar,
    "logo_id" integer,
    "phone" varchar,
    "whatsapp" varchar,
    "contact_email" varchar,
    "office_hours" varchar,
    "blog_path" varchar,
    "footer_note" varchar,
    "overview" varchar,
    "credentials" varchar,
    "measurement_i_d" varchar,
    "_status" "indus_cms_preview"."enum_website_status" DEFAULT 'draft',
    "updated_at" timestamp(3) with time zone,
    "created_at" timestamp(3) with time zone
  );

  CREATE TABLE "indus_cms_preview"."_website_v_version_offices" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" serial PRIMARY KEY NOT NULL,
    "name" varchar,
    "address" varchar,
    "phone" varchar,
    "map" varchar,
    "_uuid" varchar
  );

  CREATE TABLE "indus_cms_preview"."_website_v_version_networks" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" serial PRIMARY KEY NOT NULL,
    "label" varchar,
    "href" varchar,
    "_uuid" varchar
  );

  CREATE TABLE "indus_cms_preview"."_website_v_version_navigation" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" serial PRIMARY KEY NOT NULL,
    "label" varchar,
    "href" varchar,
    "_uuid" varchar
  );

  CREATE TABLE "indus_cms_preview"."_website_v_version_footer" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" serial PRIMARY KEY NOT NULL,
    "label" varchar,
    "href" varchar,
    "_uuid" varchar
  );

  CREATE TABLE "indus_cms_preview"."_website_v_version_actions" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" serial PRIMARY KEY NOT NULL,
    "label" varchar,
    "href" varchar,
    "_uuid" varchar
  );

  CREATE TABLE "indus_cms_preview"."_website_v_version_team" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" serial PRIMARY KEY NOT NULL,
    "name" varchar,
    "position" varchar,
    "bio" varchar,
    "portrait_id" integer,
    "_uuid" varchar
  );

  CREATE TABLE "indus_cms_preview"."_website_v_version_banners" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" serial PRIMARY KEY NOT NULL,
    "heading" varchar,
    "description" varchar,
    "image_id" integer,
    "href" varchar,
    "_uuid" varchar
  );

  CREATE TABLE "indus_cms_preview"."_website_v_version_sections_buttons" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" serial PRIMARY KEY NOT NULL,
    "label" varchar,
    "href" varchar,
    "_uuid" varchar
  );

  CREATE TABLE "indus_cms_preview"."_website_v_version_sections" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" serial PRIMARY KEY NOT NULL,
    "heading" varchar,
    "body" varchar,
    "image_id" integer,
    "_uuid" varchar
  );

  CREATE TABLE "indus_cms_preview"."_website_v_version_faqs" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" serial PRIMARY KEY NOT NULL,
    "question" varchar,
    "answer" varchar,
    "_uuid" varchar
  );

  CREATE TABLE "indus_cms_preview"."_website_v_version_testimonials" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" serial PRIMARY KEY NOT NULL,
    "author" varchar,
    "quote" varchar,
    "_uuid" varchar
  );

  CREATE TABLE "indus_cms_preview"."_website_v_version_filter_labels" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" serial PRIMARY KEY NOT NULL,
    "key" varchar,
    "label" varchar,
    "_uuid" varchar
  );

  CREATE TABLE "indus_cms_preview"."_website_v_version_pages" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" serial PRIMARY KEY NOT NULL,
    "path" varchar,
    "seo_title" varchar,
    "seo_description" varchar,
    "canonical" varchar,
    "social_image_id" integer,
    "no_index" boolean,
    "_uuid" varchar
  );

  CREATE TABLE "indus_cms_preview"."_website_v" (
    "id" serial PRIMARY KEY NOT NULL,
    "version_company" varchar,
    "version_logo_id" integer,
    "version_phone" varchar,
    "version_whatsapp" varchar,
    "version_contact_email" varchar,
    "version_office_hours" varchar,
    "version_blog_path" varchar,
    "version_footer_note" varchar,
    "version_overview" varchar,
    "version_credentials" varchar,
    "version_measurement_i_d" varchar,
    "version__status" "indus_cms_preview"."enum__website_v_version_status" DEFAULT 'draft',
    "version_updated_at" timestamp(3) with time zone,
    "version_created_at" timestamp(3) with time zone,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "latest" boolean
  );

  ALTER TABLE "indus_cms_preview"."destinations" ADD COLUMN "canonical" varchar;
  ALTER TABLE "indus_cms_preview"."destinations" ADD COLUMN "social_image_id" integer;
  ALTER TABLE "indus_cms_preview"."destinations" ADD COLUMN "no_index" boolean;
  ALTER TABLE "indus_cms_preview"."_destinations_v" ADD COLUMN "version_canonical" varchar;
  ALTER TABLE "indus_cms_preview"."_destinations_v" ADD COLUMN "version_social_image_id" integer;
  ALTER TABLE "indus_cms_preview"."_destinations_v" ADD COLUMN "version_no_index" boolean;
  ALTER TABLE "indus_cms_preview"."image_data" ADD COLUMN "object_key" varchar;
  ALTER TABLE "indus_cms_preview"."tours" ADD COLUMN "canonical" varchar;
  ALTER TABLE "indus_cms_preview"."tours" ADD COLUMN "social_image_id" integer;
  ALTER TABLE "indus_cms_preview"."tours" ADD COLUMN "no_index" boolean;
  ALTER TABLE "indus_cms_preview"."_tours_v" ADD COLUMN "version_canonical" varchar;
  ALTER TABLE "indus_cms_preview"."_tours_v" ADD COLUMN "version_social_image_id" integer;
  ALTER TABLE "indus_cms_preview"."_tours_v" ADD COLUMN "version_no_index" boolean;
  ALTER TABLE "indus_cms_preview"."payload_locked_documents_rels" ADD COLUMN "enquiries_id" integer;
  ALTER TABLE "indus_cms_preview"."payload_locked_documents_rels" ADD COLUMN "redirects_id" integer;
  ALTER TABLE "indus_cms_preview"."payload_locked_documents_rels" ADD COLUMN "activity_id" integer;
  ALTER TABLE "indus_cms_preview"."destinations_rels" ADD CONSTRAINT "destinations_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "indus_cms_preview"."destinations"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."destinations_rels" ADD CONSTRAINT "destinations_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "indus_cms_preview"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."_destinations_v_rels" ADD CONSTRAINT "_destinations_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "indus_cms_preview"."_destinations_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."_destinations_v_rels" ADD CONSTRAINT "_destinations_v_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "indus_cms_preview"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."enquiries" ADD CONSTRAINT "enquiries_assigned_to_id_users_id_fk" FOREIGN KEY ("assigned_to_id") REFERENCES "indus_cms_preview"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."website_offices" ADD CONSTRAINT "website_offices_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "indus_cms_preview"."website"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."website_networks" ADD CONSTRAINT "website_networks_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "indus_cms_preview"."website"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."website_navigation" ADD CONSTRAINT "website_navigation_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "indus_cms_preview"."website"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."website_footer" ADD CONSTRAINT "website_footer_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "indus_cms_preview"."website"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."website_actions" ADD CONSTRAINT "website_actions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "indus_cms_preview"."website"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."website_team" ADD CONSTRAINT "website_team_portrait_id_media_id_fk" FOREIGN KEY ("portrait_id") REFERENCES "indus_cms_preview"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."website_team" ADD CONSTRAINT "website_team_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "indus_cms_preview"."website"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."website_banners" ADD CONSTRAINT "website_banners_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "indus_cms_preview"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."website_banners" ADD CONSTRAINT "website_banners_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "indus_cms_preview"."website"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."website_sections_buttons" ADD CONSTRAINT "website_sections_buttons_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "indus_cms_preview"."website_sections"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."website_sections" ADD CONSTRAINT "website_sections_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "indus_cms_preview"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."website_sections" ADD CONSTRAINT "website_sections_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "indus_cms_preview"."website"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."website_faqs" ADD CONSTRAINT "website_faqs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "indus_cms_preview"."website"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."website_testimonials" ADD CONSTRAINT "website_testimonials_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "indus_cms_preview"."website"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."website_filter_labels" ADD CONSTRAINT "website_filter_labels_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "indus_cms_preview"."website"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."website_pages" ADD CONSTRAINT "website_pages_social_image_id_media_id_fk" FOREIGN KEY ("social_image_id") REFERENCES "indus_cms_preview"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."website_pages" ADD CONSTRAINT "website_pages_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "indus_cms_preview"."website"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."website" ADD CONSTRAINT "website_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "indus_cms_preview"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."_website_v_version_offices" ADD CONSTRAINT "_website_v_version_offices_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "indus_cms_preview"."_website_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."_website_v_version_networks" ADD CONSTRAINT "_website_v_version_networks_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "indus_cms_preview"."_website_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."_website_v_version_navigation" ADD CONSTRAINT "_website_v_version_navigation_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "indus_cms_preview"."_website_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."_website_v_version_footer" ADD CONSTRAINT "_website_v_version_footer_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "indus_cms_preview"."_website_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."_website_v_version_actions" ADD CONSTRAINT "_website_v_version_actions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "indus_cms_preview"."_website_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."_website_v_version_team" ADD CONSTRAINT "_website_v_version_team_portrait_id_media_id_fk" FOREIGN KEY ("portrait_id") REFERENCES "indus_cms_preview"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."_website_v_version_team" ADD CONSTRAINT "_website_v_version_team_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "indus_cms_preview"."_website_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."_website_v_version_banners" ADD CONSTRAINT "_website_v_version_banners_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "indus_cms_preview"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."_website_v_version_banners" ADD CONSTRAINT "_website_v_version_banners_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "indus_cms_preview"."_website_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."_website_v_version_sections_buttons" ADD CONSTRAINT "_website_v_version_sections_buttons_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "indus_cms_preview"."_website_v_version_sections"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."_website_v_version_sections" ADD CONSTRAINT "_website_v_version_sections_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "indus_cms_preview"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."_website_v_version_sections" ADD CONSTRAINT "_website_v_version_sections_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "indus_cms_preview"."_website_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."_website_v_version_faqs" ADD CONSTRAINT "_website_v_version_faqs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "indus_cms_preview"."_website_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."_website_v_version_testimonials" ADD CONSTRAINT "_website_v_version_testimonials_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "indus_cms_preview"."_website_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."_website_v_version_filter_labels" ADD CONSTRAINT "_website_v_version_filter_labels_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "indus_cms_preview"."_website_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."_website_v_version_pages" ADD CONSTRAINT "_website_v_version_pages_social_image_id_media_id_fk" FOREIGN KEY ("social_image_id") REFERENCES "indus_cms_preview"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."_website_v_version_pages" ADD CONSTRAINT "_website_v_version_pages_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "indus_cms_preview"."_website_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."_website_v" ADD CONSTRAINT "_website_v_version_logo_id_media_id_fk" FOREIGN KEY ("version_logo_id") REFERENCES "indus_cms_preview"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "destinations_rels_order_idx" ON "indus_cms_preview"."destinations_rels" USING btree ("order");
  CREATE INDEX "destinations_rels_parent_idx" ON "indus_cms_preview"."destinations_rels" USING btree ("parent_id");
  CREATE INDEX "destinations_rels_path_idx" ON "indus_cms_preview"."destinations_rels" USING btree ("path");
  CREATE INDEX "destinations_rels_media_id_idx" ON "indus_cms_preview"."destinations_rels" USING btree ("media_id");
  CREATE INDEX "_destinations_v_rels_order_idx" ON "indus_cms_preview"."_destinations_v_rels" USING btree ("order");
  CREATE INDEX "_destinations_v_rels_parent_idx" ON "indus_cms_preview"."_destinations_v_rels" USING btree ("parent_id");
  CREATE INDEX "_destinations_v_rels_path_idx" ON "indus_cms_preview"."_destinations_v_rels" USING btree ("path");
  CREATE INDEX "_destinations_v_rels_media_id_idx" ON "indus_cms_preview"."_destinations_v_rels" USING btree ("media_id");
  CREATE UNIQUE INDEX "enquiries_request_key_idx" ON "indus_cms_preview"."enquiries" USING btree ("request_key");
  CREATE INDEX "enquiries_assigned_to_idx" ON "indus_cms_preview"."enquiries" USING btree ("assigned_to_id");
  CREATE INDEX "enquiries_updated_at_idx" ON "indus_cms_preview"."enquiries" USING btree ("updated_at");
  CREATE INDEX "enquiries_created_at_idx" ON "indus_cms_preview"."enquiries" USING btree ("created_at");
  CREATE UNIQUE INDEX "redirects_source_idx" ON "indus_cms_preview"."redirects" USING btree ("source");
  CREATE INDEX "redirects_updated_at_idx" ON "indus_cms_preview"."redirects" USING btree ("updated_at");
  CREATE INDEX "redirects_created_at_idx" ON "indus_cms_preview"."redirects" USING btree ("created_at");
  CREATE INDEX "activity_updated_at_idx" ON "indus_cms_preview"."activity" USING btree ("updated_at");
  CREATE INDEX "activity_created_at_idx" ON "indus_cms_preview"."activity" USING btree ("created_at");
  CREATE INDEX "website_offices_order_idx" ON "indus_cms_preview"."website_offices" USING btree ("_order");
  CREATE INDEX "website_offices_parent_id_idx" ON "indus_cms_preview"."website_offices" USING btree ("_parent_id");
  CREATE INDEX "website_networks_order_idx" ON "indus_cms_preview"."website_networks" USING btree ("_order");
  CREATE INDEX "website_networks_parent_id_idx" ON "indus_cms_preview"."website_networks" USING btree ("_parent_id");
  CREATE INDEX "website_navigation_order_idx" ON "indus_cms_preview"."website_navigation" USING btree ("_order");
  CREATE INDEX "website_navigation_parent_id_idx" ON "indus_cms_preview"."website_navigation" USING btree ("_parent_id");
  CREATE INDEX "website_footer_order_idx" ON "indus_cms_preview"."website_footer" USING btree ("_order");
  CREATE INDEX "website_footer_parent_id_idx" ON "indus_cms_preview"."website_footer" USING btree ("_parent_id");
  CREATE INDEX "website_actions_order_idx" ON "indus_cms_preview"."website_actions" USING btree ("_order");
  CREATE INDEX "website_actions_parent_id_idx" ON "indus_cms_preview"."website_actions" USING btree ("_parent_id");
  CREATE INDEX "website_team_order_idx" ON "indus_cms_preview"."website_team" USING btree ("_order");
  CREATE INDEX "website_team_parent_id_idx" ON "indus_cms_preview"."website_team" USING btree ("_parent_id");
  CREATE INDEX "website_team_portrait_idx" ON "indus_cms_preview"."website_team" USING btree ("portrait_id");
  CREATE INDEX "website_banners_order_idx" ON "indus_cms_preview"."website_banners" USING btree ("_order");
  CREATE INDEX "website_banners_parent_id_idx" ON "indus_cms_preview"."website_banners" USING btree ("_parent_id");
  CREATE INDEX "website_banners_image_idx" ON "indus_cms_preview"."website_banners" USING btree ("image_id");
  CREATE INDEX "website_sections_buttons_order_idx" ON "indus_cms_preview"."website_sections_buttons" USING btree ("_order");
  CREATE INDEX "website_sections_buttons_parent_id_idx" ON "indus_cms_preview"."website_sections_buttons" USING btree ("_parent_id");
  CREATE INDEX "website_sections_order_idx" ON "indus_cms_preview"."website_sections" USING btree ("_order");
  CREATE INDEX "website_sections_parent_id_idx" ON "indus_cms_preview"."website_sections" USING btree ("_parent_id");
  CREATE INDEX "website_sections_image_idx" ON "indus_cms_preview"."website_sections" USING btree ("image_id");
  CREATE INDEX "website_faqs_order_idx" ON "indus_cms_preview"."website_faqs" USING btree ("_order");
  CREATE INDEX "website_faqs_parent_id_idx" ON "indus_cms_preview"."website_faqs" USING btree ("_parent_id");
  CREATE INDEX "website_testimonials_order_idx" ON "indus_cms_preview"."website_testimonials" USING btree ("_order");
  CREATE INDEX "website_testimonials_parent_id_idx" ON "indus_cms_preview"."website_testimonials" USING btree ("_parent_id");
  CREATE INDEX "website_filter_labels_order_idx" ON "indus_cms_preview"."website_filter_labels" USING btree ("_order");
  CREATE INDEX "website_filter_labels_parent_id_idx" ON "indus_cms_preview"."website_filter_labels" USING btree ("_parent_id");
  CREATE INDEX "website_pages_order_idx" ON "indus_cms_preview"."website_pages" USING btree ("_order");
  CREATE INDEX "website_pages_parent_id_idx" ON "indus_cms_preview"."website_pages" USING btree ("_parent_id");
  CREATE INDEX "website_pages_social_image_idx" ON "indus_cms_preview"."website_pages" USING btree ("social_image_id");
  CREATE INDEX "website_logo_idx" ON "indus_cms_preview"."website" USING btree ("logo_id");
  CREATE INDEX "website__status_idx" ON "indus_cms_preview"."website" USING btree ("_status");
  CREATE INDEX "_website_v_version_offices_order_idx" ON "indus_cms_preview"."_website_v_version_offices" USING btree ("_order");
  CREATE INDEX "_website_v_version_offices_parent_id_idx" ON "indus_cms_preview"."_website_v_version_offices" USING btree ("_parent_id");
  CREATE INDEX "_website_v_version_networks_order_idx" ON "indus_cms_preview"."_website_v_version_networks" USING btree ("_order");
  CREATE INDEX "_website_v_version_networks_parent_id_idx" ON "indus_cms_preview"."_website_v_version_networks" USING btree ("_parent_id");
  CREATE INDEX "_website_v_version_navigation_order_idx" ON "indus_cms_preview"."_website_v_version_navigation" USING btree ("_order");
  CREATE INDEX "_website_v_version_navigation_parent_id_idx" ON "indus_cms_preview"."_website_v_version_navigation" USING btree ("_parent_id");
  CREATE INDEX "_website_v_version_footer_order_idx" ON "indus_cms_preview"."_website_v_version_footer" USING btree ("_order");
  CREATE INDEX "_website_v_version_footer_parent_id_idx" ON "indus_cms_preview"."_website_v_version_footer" USING btree ("_parent_id");
  CREATE INDEX "_website_v_version_actions_order_idx" ON "indus_cms_preview"."_website_v_version_actions" USING btree ("_order");
  CREATE INDEX "_website_v_version_actions_parent_id_idx" ON "indus_cms_preview"."_website_v_version_actions" USING btree ("_parent_id");
  CREATE INDEX "_website_v_version_team_order_idx" ON "indus_cms_preview"."_website_v_version_team" USING btree ("_order");
  CREATE INDEX "_website_v_version_team_parent_id_idx" ON "indus_cms_preview"."_website_v_version_team" USING btree ("_parent_id");
  CREATE INDEX "_website_v_version_team_portrait_idx" ON "indus_cms_preview"."_website_v_version_team" USING btree ("portrait_id");
  CREATE INDEX "_website_v_version_banners_order_idx" ON "indus_cms_preview"."_website_v_version_banners" USING btree ("_order");
  CREATE INDEX "_website_v_version_banners_parent_id_idx" ON "indus_cms_preview"."_website_v_version_banners" USING btree ("_parent_id");
  CREATE INDEX "_website_v_version_banners_image_idx" ON "indus_cms_preview"."_website_v_version_banners" USING btree ("image_id");
  CREATE INDEX "_website_v_version_sections_buttons_order_idx" ON "indus_cms_preview"."_website_v_version_sections_buttons" USING btree ("_order");
  CREATE INDEX "_website_v_version_sections_buttons_parent_id_idx" ON "indus_cms_preview"."_website_v_version_sections_buttons" USING btree ("_parent_id");
  CREATE INDEX "_website_v_version_sections_order_idx" ON "indus_cms_preview"."_website_v_version_sections" USING btree ("_order");
  CREATE INDEX "_website_v_version_sections_parent_id_idx" ON "indus_cms_preview"."_website_v_version_sections" USING btree ("_parent_id");
  CREATE INDEX "_website_v_version_sections_image_idx" ON "indus_cms_preview"."_website_v_version_sections" USING btree ("image_id");
  CREATE INDEX "_website_v_version_faqs_order_idx" ON "indus_cms_preview"."_website_v_version_faqs" USING btree ("_order");
  CREATE INDEX "_website_v_version_faqs_parent_id_idx" ON "indus_cms_preview"."_website_v_version_faqs" USING btree ("_parent_id");
  CREATE INDEX "_website_v_version_testimonials_order_idx" ON "indus_cms_preview"."_website_v_version_testimonials" USING btree ("_order");
  CREATE INDEX "_website_v_version_testimonials_parent_id_idx" ON "indus_cms_preview"."_website_v_version_testimonials" USING btree ("_parent_id");
  CREATE INDEX "_website_v_version_filter_labels_order_idx" ON "indus_cms_preview"."_website_v_version_filter_labels" USING btree ("_order");
  CREATE INDEX "_website_v_version_filter_labels_parent_id_idx" ON "indus_cms_preview"."_website_v_version_filter_labels" USING btree ("_parent_id");
  CREATE INDEX "_website_v_version_pages_order_idx" ON "indus_cms_preview"."_website_v_version_pages" USING btree ("_order");
  CREATE INDEX "_website_v_version_pages_parent_id_idx" ON "indus_cms_preview"."_website_v_version_pages" USING btree ("_parent_id");
  CREATE INDEX "_website_v_version_pages_social_image_idx" ON "indus_cms_preview"."_website_v_version_pages" USING btree ("social_image_id");
  CREATE INDEX "_website_v_version_version_logo_idx" ON "indus_cms_preview"."_website_v" USING btree ("version_logo_id");
  CREATE INDEX "_website_v_version_version__status_idx" ON "indus_cms_preview"."_website_v" USING btree ("version__status");
  CREATE INDEX "_website_v_created_at_idx" ON "indus_cms_preview"."_website_v" USING btree ("created_at");
  CREATE INDEX "_website_v_updated_at_idx" ON "indus_cms_preview"."_website_v" USING btree ("updated_at");
  CREATE INDEX "_website_v_latest_idx" ON "indus_cms_preview"."_website_v" USING btree ("latest");
  ALTER TABLE "indus_cms_preview"."destinations" ADD CONSTRAINT "destinations_social_image_id_media_id_fk" FOREIGN KEY ("social_image_id") REFERENCES "indus_cms_preview"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."_destinations_v" ADD CONSTRAINT "_destinations_v_version_social_image_id_media_id_fk" FOREIGN KEY ("version_social_image_id") REFERENCES "indus_cms_preview"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."tours" ADD CONSTRAINT "tours_social_image_id_media_id_fk" FOREIGN KEY ("social_image_id") REFERENCES "indus_cms_preview"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."_tours_v" ADD CONSTRAINT "_tours_v_version_social_image_id_media_id_fk" FOREIGN KEY ("version_social_image_id") REFERENCES "indus_cms_preview"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_enquiries_fk" FOREIGN KEY ("enquiries_id") REFERENCES "indus_cms_preview"."enquiries"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_redirects_fk" FOREIGN KEY ("redirects_id") REFERENCES "indus_cms_preview"."redirects"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_activity_fk" FOREIGN KEY ("activity_id") REFERENCES "indus_cms_preview"."activity"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "destinations_social_image_idx" ON "indus_cms_preview"."destinations" USING btree ("social_image_id");
  CREATE INDEX "_destinations_v_version_version_social_image_idx" ON "indus_cms_preview"."_destinations_v" USING btree ("version_social_image_id");
  CREATE INDEX "tours_social_image_idx" ON "indus_cms_preview"."tours" USING btree ("social_image_id");
  CREATE INDEX "_tours_v_version_version_social_image_idx" ON "indus_cms_preview"."_tours_v" USING btree ("version_social_image_id");
  CREATE INDEX "payload_locked_documents_rels_enquiries_id_idx" ON "indus_cms_preview"."payload_locked_documents_rels" USING btree ("enquiries_id");
  CREATE INDEX "payload_locked_documents_rels_redirects_id_idx" ON "indus_cms_preview"."payload_locked_documents_rels" USING btree ("redirects_id");
  CREATE INDEX "payload_locked_documents_rels_activity_id_idx" ON "indus_cms_preview"."payload_locked_documents_rels" USING btree ("activity_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  DROP TABLE "indus_cms_preview"."submission_limits";
   ALTER TABLE "indus_cms_preview"."destinations_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "indus_cms_preview"."_destinations_v_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "indus_cms_preview"."enquiries" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "indus_cms_preview"."redirects" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "indus_cms_preview"."activity" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "indus_cms_preview"."website_offices" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "indus_cms_preview"."website_networks" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "indus_cms_preview"."website_navigation" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "indus_cms_preview"."website_footer" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "indus_cms_preview"."website_actions" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "indus_cms_preview"."website_team" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "indus_cms_preview"."website_banners" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "indus_cms_preview"."website_sections_buttons" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "indus_cms_preview"."website_sections" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "indus_cms_preview"."website_faqs" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "indus_cms_preview"."website_testimonials" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "indus_cms_preview"."website_filter_labels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "indus_cms_preview"."website_pages" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "indus_cms_preview"."website" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "indus_cms_preview"."_website_v_version_offices" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "indus_cms_preview"."_website_v_version_networks" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "indus_cms_preview"."_website_v_version_navigation" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "indus_cms_preview"."_website_v_version_footer" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "indus_cms_preview"."_website_v_version_actions" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "indus_cms_preview"."_website_v_version_team" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "indus_cms_preview"."_website_v_version_banners" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "indus_cms_preview"."_website_v_version_sections_buttons" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "indus_cms_preview"."_website_v_version_sections" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "indus_cms_preview"."_website_v_version_faqs" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "indus_cms_preview"."_website_v_version_testimonials" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "indus_cms_preview"."_website_v_version_filter_labels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "indus_cms_preview"."_website_v_version_pages" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "indus_cms_preview"."_website_v" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "indus_cms_preview"."destinations_rels" CASCADE;
  DROP TABLE "indus_cms_preview"."_destinations_v_rels" CASCADE;
  DROP TABLE "indus_cms_preview"."enquiries" CASCADE;
  DROP TABLE "indus_cms_preview"."redirects" CASCADE;
  DROP TABLE "indus_cms_preview"."activity" CASCADE;
  DROP TABLE "indus_cms_preview"."website_offices" CASCADE;
  DROP TABLE "indus_cms_preview"."website_networks" CASCADE;
  DROP TABLE "indus_cms_preview"."website_navigation" CASCADE;
  DROP TABLE "indus_cms_preview"."website_footer" CASCADE;
  DROP TABLE "indus_cms_preview"."website_actions" CASCADE;
  DROP TABLE "indus_cms_preview"."website_team" CASCADE;
  DROP TABLE "indus_cms_preview"."website_banners" CASCADE;
  DROP TABLE "indus_cms_preview"."website_sections_buttons" CASCADE;
  DROP TABLE "indus_cms_preview"."website_sections" CASCADE;
  DROP TABLE "indus_cms_preview"."website_faqs" CASCADE;
  DROP TABLE "indus_cms_preview"."website_testimonials" CASCADE;
  DROP TABLE "indus_cms_preview"."website_filter_labels" CASCADE;
  DROP TABLE "indus_cms_preview"."website_pages" CASCADE;
  DROP TABLE "indus_cms_preview"."website" CASCADE;
  DROP TABLE "indus_cms_preview"."_website_v_version_offices" CASCADE;
  DROP TABLE "indus_cms_preview"."_website_v_version_networks" CASCADE;
  DROP TABLE "indus_cms_preview"."_website_v_version_navigation" CASCADE;
  DROP TABLE "indus_cms_preview"."_website_v_version_footer" CASCADE;
  DROP TABLE "indus_cms_preview"."_website_v_version_actions" CASCADE;
  DROP TABLE "indus_cms_preview"."_website_v_version_team" CASCADE;
  DROP TABLE "indus_cms_preview"."_website_v_version_banners" CASCADE;
  DROP TABLE "indus_cms_preview"."_website_v_version_sections_buttons" CASCADE;
  DROP TABLE "indus_cms_preview"."_website_v_version_sections" CASCADE;
  DROP TABLE "indus_cms_preview"."_website_v_version_faqs" CASCADE;
  DROP TABLE "indus_cms_preview"."_website_v_version_testimonials" CASCADE;
  DROP TABLE "indus_cms_preview"."_website_v_version_filter_labels" CASCADE;
  DROP TABLE "indus_cms_preview"."_website_v_version_pages" CASCADE;
  DROP TABLE "indus_cms_preview"."_website_v" CASCADE;
  ALTER TABLE "indus_cms_preview"."destinations" DROP CONSTRAINT "destinations_social_image_id_media_id_fk";

  ALTER TABLE "indus_cms_preview"."_destinations_v" DROP CONSTRAINT "_destinations_v_version_social_image_id_media_id_fk";

  ALTER TABLE "indus_cms_preview"."tours" DROP CONSTRAINT "tours_social_image_id_media_id_fk";

  ALTER TABLE "indus_cms_preview"."_tours_v" DROP CONSTRAINT "_tours_v_version_social_image_id_media_id_fk";

  ALTER TABLE "indus_cms_preview"."payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_enquiries_fk";

  ALTER TABLE "indus_cms_preview"."payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_redirects_fk";

  ALTER TABLE "indus_cms_preview"."payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_activity_fk";

  DROP INDEX "indus_cms_preview"."destinations_social_image_idx";
  DROP INDEX "indus_cms_preview"."_destinations_v_version_version_social_image_idx";
  DROP INDEX "indus_cms_preview"."tours_social_image_idx";
  DROP INDEX "indus_cms_preview"."_tours_v_version_version_social_image_idx";
  DROP INDEX "indus_cms_preview"."payload_locked_documents_rels_enquiries_id_idx";
  DROP INDEX "indus_cms_preview"."payload_locked_documents_rels_redirects_id_idx";
  DROP INDEX "indus_cms_preview"."payload_locked_documents_rels_activity_id_idx";
  ALTER TABLE "indus_cms_preview"."destinations" DROP COLUMN "canonical";
  ALTER TABLE "indus_cms_preview"."destinations" DROP COLUMN "social_image_id";
  ALTER TABLE "indus_cms_preview"."destinations" DROP COLUMN "no_index";
  ALTER TABLE "indus_cms_preview"."_destinations_v" DROP COLUMN "version_canonical";
  ALTER TABLE "indus_cms_preview"."_destinations_v" DROP COLUMN "version_social_image_id";
  ALTER TABLE "indus_cms_preview"."_destinations_v" DROP COLUMN "version_no_index";
  ALTER TABLE "indus_cms_preview"."tours" DROP COLUMN "canonical";
  ALTER TABLE "indus_cms_preview"."tours" DROP COLUMN "social_image_id";
  ALTER TABLE "indus_cms_preview"."tours" DROP COLUMN "no_index";
  ALTER TABLE "indus_cms_preview"."_tours_v" DROP COLUMN "version_canonical";
  ALTER TABLE "indus_cms_preview"."_tours_v" DROP COLUMN "version_social_image_id";
  ALTER TABLE "indus_cms_preview"."_tours_v" DROP COLUMN "version_no_index";
  ALTER TABLE "indus_cms_preview"."image_data" DROP COLUMN "object_key";
  ALTER TABLE "indus_cms_preview"."payload_locked_documents_rels" DROP COLUMN "enquiries_id";
  ALTER TABLE "indus_cms_preview"."payload_locked_documents_rels" DROP COLUMN "redirects_id";
  ALTER TABLE "indus_cms_preview"."payload_locked_documents_rels" DROP COLUMN "activity_id";
  DROP TYPE "indus_cms_preview"."enum_enquiries_visitor";
  DROP TYPE "indus_cms_preview"."enum_enquiries_delivery";
  DROP TYPE "indus_cms_preview"."enum_enquiries_status";
  DROP TYPE "indus_cms_preview"."enum_redirects_code";
  DROP TYPE "indus_cms_preview"."enum_website_status";
  DROP TYPE "indus_cms_preview"."enum__website_v_version_status";`)
}
