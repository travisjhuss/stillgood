ALTER TABLE "listings" ADD COLUMN "featured_position" integer;--> statement-breakpoint
ALTER TABLE "stores" ADD COLUMN "theme" jsonb;--> statement-breakpoint
CREATE UNIQUE INDEX "listings_store_id_featured_position_unique" ON "listings" USING btree ("store_id","featured_position");--> statement-breakpoint
ALTER TABLE "listings" ADD CONSTRAINT "listings_featured_position_check" CHECK ("listings"."featured_position" between 1 and 3);--> statement-breakpoint
ALTER TABLE "listings" ADD CONSTRAINT "listings_featured_status_check" CHECK ("listings"."featured_position" is null or "listings"."status" in ('published', 'reserved'));