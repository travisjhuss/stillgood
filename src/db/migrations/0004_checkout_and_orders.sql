CREATE TYPE "public"."checkout_status" AS ENUM('open', 'closed', 'paid', 'refund_due', 'refunded');--> statement-breakpoint
CREATE TYPE "public"."order_status" AS ENUM('paid', 'shipped', 'delivered', 'under_review', 'released', 'refunded');--> statement-breakpoint
CREATE TABLE "checkouts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"listing_id" uuid NOT NULL,
	"visitor_key" text NOT NULL,
	"buyer_id" text,
	"status" "checkout_status" DEFAULT 'open' NOT NULL,
	"item_price_cents" integer NOT NULL,
	"shipping_cents" integer NOT NULL,
	"email" text,
	"ship_to_name" text,
	"ship_to_street" text,
	"ship_to_unit" text,
	"ship_to_city" text,
	"ship_to_state" text,
	"ship_to_zip" text,
	"stripe_session_id" text,
	"payment_id" text,
	"refund_id" text,
	"refund_attempts" integer DEFAULT 0 NOT NULL,
	"refund_tried_at" timestamp with time zone,
	"refund_error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "checkouts_stripe_session_id_unique" UNIQUE("stripe_session_id"),
	CONSTRAINT "checkouts_payment_id_unique" UNIQUE("payment_id"),
	CONSTRAINT "checkouts_refund_id_unique" UNIQUE("refund_id"),
	CONSTRAINT "checkouts_amounts_check" CHECK ("checkouts"."item_price_cents" > 0 and "checkouts"."shipping_cents" >= 0),
	CONSTRAINT "checkouts_refund_check" CHECK ("checkouts"."status" not in ('refund_due', 'refunded') or "checkouts"."payment_id" is not null),
	CONSTRAINT "checkouts_closed_details_check" CHECK ("checkouts"."status" <> 'closed' or num_nonnulls("checkouts"."email", "checkouts"."ship_to_name", "checkouts"."ship_to_street", "checkouts"."ship_to_unit", "checkouts"."ship_to_city", "checkouts"."ship_to_state", "checkouts"."ship_to_zip") = 0)
);
--> statement-breakpoint
CREATE TABLE "hold_cooldowns" (
	"listing_id" uuid NOT NULL,
	"visitor_key" text NOT NULL,
	"email" text,
	"wait_until" timestamp with time zone NOT NULL,
	CONSTRAINT "hold_cooldowns_listing_id_visitor_key_pk" PRIMARY KEY("listing_id","visitor_key")
);
--> statement-breakpoint
CREATE TABLE "orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"listing_id" uuid NOT NULL,
	"buyer_id" text,
	"buyer_email" text NOT NULL,
	"status" "order_status" DEFAULT 'paid' NOT NULL,
	"item_price_cents" integer NOT NULL,
	"shipping_cents" integer NOT NULL,
	"fee_cents" integer NOT NULL,
	"ship_to_name" text NOT NULL,
	"ship_to_street" text NOT NULL,
	"ship_to_unit" text,
	"ship_to_city" text NOT NULL,
	"ship_to_state" text NOT NULL,
	"ship_to_zip" text NOT NULL,
	"payment_id" text NOT NULL,
	"access_token" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "orders_payment_id_unique" UNIQUE("payment_id"),
	CONSTRAINT "orders_access_token_unique" UNIQUE("access_token"),
	CONSTRAINT "orders_amounts_check" CHECK ("orders"."item_price_cents" > 0 and "orders"."shipping_cents" >= 0 and "orders"."fee_cents" >= 0)
);
--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN "reserved_until" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN "reserved_by" text;--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN "hold_extended" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "checkouts" ADD CONSTRAINT "checkouts_listing_id_listings_id_fk" FOREIGN KEY ("listing_id") REFERENCES "public"."listings"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checkouts" ADD CONSTRAINT "checkouts_buyer_id_users_id_fk" FOREIGN KEY ("buyer_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hold_cooldowns" ADD CONSTRAINT "hold_cooldowns_listing_id_listings_id_fk" FOREIGN KEY ("listing_id") REFERENCES "public"."listings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_listing_id_listings_id_fk" FOREIGN KEY ("listing_id") REFERENCES "public"."listings"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_buyer_id_users_id_fk" FOREIGN KEY ("buyer_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "checkouts_listing_id_idx" ON "checkouts" USING btree ("listing_id");--> statement-breakpoint
CREATE INDEX "checkouts_status_idx" ON "checkouts" USING btree ("status");--> statement-breakpoint
CREATE INDEX "hold_cooldowns_wait_until_idx" ON "hold_cooldowns" USING btree ("wait_until");--> statement-breakpoint
CREATE UNIQUE INDEX "orders_listing_id_active_unique" ON "orders" USING btree ("listing_id") WHERE "orders"."status" <> 'refunded';--> statement-breakpoint
CREATE INDEX "listings_reserved_by_idx" ON "listings" USING btree ("reserved_by");--> statement-breakpoint
ALTER TABLE "listings" ADD CONSTRAINT "listings_hold_check" CHECK (("listings"."status" = 'reserved' and "listings"."reserved_until" is not null and "listings"."reserved_by" is not null) or ("listings"."status" <> 'reserved' and "listings"."reserved_until" is null and "listings"."reserved_by" is null and not "listings"."hold_extended"));