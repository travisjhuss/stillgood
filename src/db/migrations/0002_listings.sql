CREATE TYPE "public"."listing_status" AS ENUM('draft', 'published', 'reserved', 'sold', 'removed');--> statement-breakpoint
CREATE TYPE "public"."photo_type" AS ENUM('front', 'back', 'tag', 'flaw', 'angle');--> statement-breakpoint
CREATE TABLE "listings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"status" "listing_status" DEFAULT 'draft' NOT NULL,
	"name" text DEFAULT '' NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"category" text,
	"era" text,
	"size" text,
	"brand" text,
	"brand_unknown" boolean DEFAULT false NOT NULL,
	"materials" text,
	"materials_unknown" boolean DEFAULT false NOT NULL,
	"condition" text,
	"flaws" text,
	"no_flaws" boolean DEFAULT false NOT NULL,
	"price_cents" integer,
	"package_weight_oz" integer,
	"published_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"search" "tsvector" GENERATED ALWAYS AS (to_tsvector('english', name || ' ' || description || ' ' || coalesce(category, '') || ' ' || coalesce(brand, '') || ' ' || coalesce(materials, '')) || to_tsvector('simple', coalesce(size, '') || ' ' || coalesce(era, '') || ' ' || coalesce(right(era, 3), ''))) STORED,
	CONSTRAINT "listings_price_check" CHECK ("listings"."price_cents" >= 100),
	CONSTRAINT "listings_weight_check" CHECK ("listings"."package_weight_oz" > 0),
	CONSTRAINT "listings_complete_check" CHECK ("listings"."status" in ('draft', 'removed') or ("listings"."name" <> '' and "listings"."category" is not null and "listings"."era" is not null and "listings"."condition" is not null and "listings"."price_cents" is not null and "listings"."package_weight_oz" is not null and "listings"."published_at" is not null))
);
--> statement-breakpoint
CREATE TABLE "measurements" (
	"listing_id" uuid NOT NULL,
	"name" text NOT NULL,
	"inches" numeric(5, 2) NOT NULL,
	CONSTRAINT "measurements_listing_id_name_pk" PRIMARY KEY("listing_id","name")
);
--> statement-breakpoint
CREATE TABLE "photos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"listing_id" uuid NOT NULL,
	"image_url" text NOT NULL,
	"type" "photo_type" NOT NULL,
	"position" integer NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	CONSTRAINT "photos_position_check" CHECK ("photos"."position" between 1 and 8)
);
--> statement-breakpoint
ALTER TABLE "listings" ADD CONSTRAINT "listings_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "measurements" ADD CONSTRAINT "measurements_listing_id_listings_id_fk" FOREIGN KEY ("listing_id") REFERENCES "public"."listings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "photos" ADD CONSTRAINT "photos_listing_id_listings_id_fk" FOREIGN KEY ("listing_id") REFERENCES "public"."listings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "listings_store_id_idx" ON "listings" USING btree ("store_id");--> statement-breakpoint
CREATE INDEX "listings_status_published_at_idx" ON "listings" USING btree ("status","published_at");--> statement-breakpoint
CREATE INDEX "listings_search_idx" ON "listings" USING gin ("search");--> statement-breakpoint
CREATE UNIQUE INDEX "photos_listing_id_position_unique" ON "photos" USING btree ("listing_id","position");