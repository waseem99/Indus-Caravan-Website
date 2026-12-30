import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "indus_cms_preview"."enum_articles_status" AS ENUM('draft', 'published');
  CREATE TYPE "indus_cms_preview"."enum__articles_v_version_status" AS ENUM('draft', 'published');
  ALTER TYPE "indus_cms_preview"."enum_users_role" ADD VALUE 'author';
  ALTER TYPE "indus_cms_preview"."enum_users_role" ADD VALUE 'enquiries';
  CREATE TABLE "indus_cms_preview"."articles" (
    "id" serial PRIMARY KEY NOT NULL,
    "title" varchar,
    "slug" varchar,
    "byline" varchar,
    "category" varchar,
    "summary" varchar,
    "body" varchar,
    "cover_id" integer,
    "seo_title" varchar,
    "seo_description" varchar,
    "source_path" varchar,
    "visible_from" timestamp(3) with time zone,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "_status" "indus_cms_preview"."enum_articles_status" DEFAULT 'draft'
  );

  CREATE TABLE "indus_cms_preview"."articles_texts" (
    "id" serial PRIMARY KEY NOT NULL,
    "order" integer NOT NULL,
    "parent_id" integer NOT NULL,
    "path" varchar NOT NULL,
    "text" varchar
  );

  CREATE TABLE "indus_cms_preview"."articles_rels" (
    "id" serial PRIMARY KEY NOT NULL,
    "order" integer,
    "parent_id" integer NOT NULL,
    "path" varchar NOT NULL,
    "tours_id" integer,
    "destinations_id" integer
  );

  CREATE TABLE "indus_cms_preview"."_articles_v" (
    "id" serial PRIMARY KEY NOT NULL,
    "parent_id" integer,
    "version_title" varchar,
    "version_slug" varchar,
    "version_byline" varchar,
    "version_category" varchar,
    "version_summary" varchar,
    "version_body" varchar,
    "version_cover_id" integer,
    "version_seo_title" varchar,
    "version_seo_description" varchar,
    "version_source_path" varchar,
    "version_visible_from" timestamp(3) with time zone,
    "version_updated_at" timestamp(3) with time zone,
    "version_created_at" timestamp(3) with time zone,
    "version__status" "indus_cms_preview"."enum__articles_v_version_status" DEFAULT 'draft',
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "latest" boolean
  );

  CREATE TABLE "indus_cms_preview"."_articles_v_texts" (
    "id" serial PRIMARY KEY NOT NULL,
    "order" integer NOT NULL,
    "parent_id" integer NOT NULL,
    "path" varchar NOT NULL,
    "text" varchar
  );

  CREATE TABLE "indus_cms_preview"."_articles_v_rels" (
    "id" serial PRIMARY KEY NOT NULL,
    "order" integer,
    "parent_id" integer NOT NULL,
    "path" varchar NOT NULL,
    "tours_id" integer,
    "destinations_id" integer
  );

  ALTER TABLE "indus_cms_preview"."payload_locked_documents_rels" ADD COLUMN "articles_id" integer;
  ALTER TABLE "indus_cms_preview"."articles" ADD CONSTRAINT "articles_cover_id_media_id_fk" FOREIGN KEY ("cover_id") REFERENCES "indus_cms_preview"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."articles_texts" ADD CONSTRAINT "articles_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "indus_cms_preview"."articles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."articles_rels" ADD CONSTRAINT "articles_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "indus_cms_preview"."articles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."articles_rels" ADD CONSTRAINT "articles_rels_tours_fk" FOREIGN KEY ("tours_id") REFERENCES "indus_cms_preview"."tours"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."articles_rels" ADD CONSTRAINT "articles_rels_destinations_fk" FOREIGN KEY ("destinations_id") REFERENCES "indus_cms_preview"."destinations"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."_articles_v" ADD CONSTRAINT "_articles_v_parent_id_articles_id_fk" FOREIGN KEY ("parent_id") REFERENCES "indus_cms_preview"."articles"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."_articles_v" ADD CONSTRAINT "_articles_v_version_cover_id_media_id_fk" FOREIGN KEY ("version_cover_id") REFERENCES "indus_cms_preview"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."_articles_v_texts" ADD CONSTRAINT "_articles_v_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "indus_cms_preview"."_articles_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."_articles_v_rels" ADD CONSTRAINT "_articles_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "indus_cms_preview"."_articles_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."_articles_v_rels" ADD CONSTRAINT "_articles_v_rels_tours_fk" FOREIGN KEY ("tours_id") REFERENCES "indus_cms_preview"."tours"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "indus_cms_preview"."_articles_v_rels" ADD CONSTRAINT "_articles_v_rels_destinations_fk" FOREIGN KEY ("destinations_id") REFERENCES "indus_cms_preview"."destinations"("id") ON DELETE cascade ON UPDATE no action;
  CREATE UNIQUE INDEX "articles_slug_idx" ON "indus_cms_preview"."articles" USING btree ("slug");
  CREATE INDEX "articles_cover_idx" ON "indus_cms_preview"."articles" USING btree ("cover_id");
  CREATE INDEX "articles_updated_at_idx" ON "indus_cms_preview"."articles" USING btree ("updated_at");
  CREATE INDEX "articles_created_at_idx" ON "indus_cms_preview"."articles" USING btree ("created_at");
  CREATE INDEX "articles__status_idx" ON "indus_cms_preview"."articles" USING btree ("_status");
  CREATE INDEX "articles_texts_order_parent" ON "indus_cms_preview"."articles_texts" USING btree ("order","parent_id");
  CREATE INDEX "articles_rels_order_idx" ON "indus_cms_preview"."articles_rels" USING btree ("order");
  CREATE INDEX "articles_rels_parent_idx" ON "indus_cms_preview"."articles_rels" USING btree ("parent_id");
  CREATE INDEX "articles_rels_path_idx" ON "indus_cms_preview"."articles_rels" USING btree ("path");
  CREATE INDEX "articles_rels_tours_id_idx" ON "indus_cms_preview"."articles_rels" USING btree ("tours_id");
  CREATE INDEX "articles_rels_destinations_id_idx" ON "indus_cms_preview"."articles_rels" USING btree ("destinations_id");
  CREATE INDEX "_articles_v_parent_idx" ON "indus_cms_preview"."_articles_v" USING btree ("parent_id");
  CREATE INDEX "_articles_v_version_version_slug_idx" ON "indus_cms_preview"."_articles_v" USING btree ("version_slug");
  CREATE INDEX "_articles_v_version_version_cover_idx" ON "indus_cms_preview"."_articles_v" USING btree ("version_cover_id");
  CREATE INDEX "_articles_v_version_version_updated_at_idx" ON "indus_cms_preview"."_articles_v" USING btree ("version_updated_at");
  CREATE INDEX "_articles_v_version_version_created_at_idx" ON "indus_cms_preview"."_articles_v" USING btree ("version_created_at");
  CREATE INDEX "_articles_v_version_version__status_idx" ON "indus_cms_preview"."_articles_v" USING btree ("version__status");
  CREATE INDEX "_articles_v_created_at_idx" ON "indus_cms_preview"."_articles_v" USING btree ("created_at");
  CREATE INDEX "_articles_v_updated_at_idx" ON "indus_cms_preview"."_articles_v" USING btree ("updated_at");
  CREATE INDEX "_articles_v_latest_idx" ON "indus_cms_preview"."_articles_v" USING btree ("latest");
  CREATE INDEX "_articles_v_texts_order_parent" ON "indus_cms_preview"."_articles_v_texts" USING btree ("order","parent_id");
  CREATE INDEX "_articles_v_rels_order_idx" ON "indus_cms_preview"."_articles_v_rels" USING btree ("order");
  CREATE INDEX "_articles_v_rels_parent_idx" ON "indus_cms_preview"."_articles_v_rels" USING btree ("parent_id");
  CREATE INDEX "_articles_v_rels_path_idx" ON "indus_cms_preview"."_articles_v_rels" USING btree ("path");
  CREATE INDEX "_articles_v_rels_tours_id_idx" ON "indus_cms_preview"."_articles_v_rels" USING btree ("tours_id");
  CREATE INDEX "_articles_v_rels_destinations_id_idx" ON "indus_cms_preview"."_articles_v_rels" USING btree ("destinations_id");
  ALTER TABLE "indus_cms_preview"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_articles_fk" FOREIGN KEY ("articles_id") REFERENCES "indus_cms_preview"."articles"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_articles_id_idx" ON "indus_cms_preview"."payload_locked_documents_rels" USING btree ("articles_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "indus_cms_preview"."articles" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "indus_cms_preview"."articles_texts" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "indus_cms_preview"."articles_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "indus_cms_preview"."_articles_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "indus_cms_preview"."_articles_v_texts" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "indus_cms_preview"."_articles_v_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "indus_cms_preview"."articles" CASCADE;
  DROP TABLE "indus_cms_preview"."articles_texts" CASCADE;
  DROP TABLE "indus_cms_preview"."articles_rels" CASCADE;
  DROP TABLE "indus_cms_preview"."_articles_v" CASCADE;
  DROP TABLE "indus_cms_preview"."_articles_v_texts" CASCADE;
  DROP TABLE "indus_cms_preview"."_articles_v_rels" CASCADE;
  ALTER TABLE "indus_cms_preview"."payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_articles_fk";

  ALTER TABLE "indus_cms_preview"."users" ALTER COLUMN "role" DROP DEFAULT;
  ALTER TABLE "indus_cms_preview"."users" ALTER COLUMN "role" SET DATA TYPE text;
  DROP TYPE "indus_cms_preview"."enum_users_role";
  CREATE TYPE "indus_cms_preview"."enum_users_role" AS ENUM('admin', 'editor');
  ALTER TABLE "indus_cms_preview"."users" ALTER COLUMN "role" SET DATA TYPE "indus_cms_preview"."enum_users_role" USING "role"::"indus_cms_preview"."enum_users_role";
  ALTER TABLE "indus_cms_preview"."users" ALTER COLUMN "role" SET DEFAULT 'editor'::"indus_cms_preview"."enum_users_role";
  DROP INDEX "indus_cms_preview"."payload_locked_documents_rels_articles_id_idx";
  ALTER TABLE "indus_cms_preview"."payload_locked_documents_rels" DROP COLUMN "articles_id";
  DROP TYPE "indus_cms_preview"."enum_articles_status";
  DROP TYPE "indus_cms_preview"."enum__articles_v_version_status";`)
}
