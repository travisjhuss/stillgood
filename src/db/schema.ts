import { relations, sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  customType,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

// Each milestone adds the tables and columns it needs, following docs/data-model.md.

/** A date and time that keeps its time zone. */
const moment = (name: string) => timestamp(name, { withTimezone: true });

const createdAt = () => moment("created_at").notNull().defaultNow();
const updatedAt = () =>
  moment("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

// Better Auth reads and writes the next five tables, so it decides their fields.

/** People with an account. One account can both buy and sell. */
export const users = pgTable("users", {
  id: text("id").primaryKey(),
  /** Better Auth requires a name. Stillgood does not ask for one, so it holds the username. */
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  /** Lowercase, so names that differ only by capitals count as the same. */
  username: text("username").notNull().unique(),
  /** The username with the capitals the person typed. */
  displayUsername: text("display_username"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

const userId = () =>
  text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" });

/** One row per signed-in browser. */
export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    token: text("token").notNull().unique(),
    expiresAt: moment("expires_at").notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: userId(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index("sessions_user_id_idx").on(table.userId)],
);

/** How a person signs in. Holds the password hash; the token fields are for other providers. */
export const accounts = pgTable(
  "accounts",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: userId(),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: moment("access_token_expires_at"),
    refreshTokenExpiresAt: moment("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index("accounts_user_id_idx").on(table.userId)],
);

/** Password reset links that are waiting to be used. */
export const verifications = pgTable(
  "verifications",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: moment("expires_at").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index("verifications_identifier_idx").on(table.identifier)],
);

/** Counts recent tries, so sign-in and email requests can be slowed down. */
export const rateLimits = pgTable("rate_limits", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  /** Milliseconds since 1970, as Better Auth stores it. */
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

// Named here because the store actions tell people which value was already taken.
export const STORE_OWNER_UNIQUE = "stores_owner_id_unique";
export const STORE_NAME_UNIQUE = "stores_name_unique";
export const STORE_SLUG_UNIQUE = "stores_slug_unique";

/** A seller's store. Each account can have one. */
export const stores = pgTable(
  "stores",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    /** The last part of the store's web address. Never changes, so shared links keep working. */
    slug: text("slug").notNull(),
    bio: text("bio").notNull(),
    aestheticTags: text("aesthetic_tags").array().notNull(),
    /** The store's look, read with parseStoreTheme. Empty until the seller picks one. */
    theme: jsonb("theme"),
    // Private. Only the owner's own pages and, later, shipping labels may read these.
    shipFromStreet: text("ship_from_street").notNull(),
    shipFromUnit: text("ship_from_unit"),
    shipFromCity: text("ship_from_city").notNull(),
    shipFromState: text("ship_from_state").notNull(),
    shipFromZip: text("ship_from_zip").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex(STORE_OWNER_UNIQUE).on(table.ownerId),
    // Lowercase, so names that differ only by capitals count as the same.
    uniqueIndex(STORE_NAME_UNIQUE).on(sql`lower(${table.name})`),
    uniqueIndex(STORE_SLUG_UNIQUE).on(table.slug),
  ],
);

/** Where a listing is in its life. Only published ones are public. */
export const listingStatus = pgEnum("listing_status", [
  "draft",
  "published",
  "reserved",
  "sold",
  "removed",
]);

/** What a photo shows. */
export const photoType = pgEnum("photo_type", ["front", "back", "tag", "flaw", "angle"]);

/** Postgres's own type for searchable text. */
const searchText = customType<{ data: string }>({ dataType: () => "tsvector" });

/** One item for sale. Empty fields are allowed only while it is a draft. */
export const listings = pgTable(
  "listings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    status: listingStatus("status").notNull().default("draft"),
    name: text("name").notNull().default(""),
    description: text("description").notNull().default(""),
    // Plain text, so adding a category or era later needs no migration. The form checks both.
    category: text("category"),
    era: text("era"),
    size: text("size"),
    brand: text("brand"),
    brandUnknown: boolean("brand_unknown").notNull().default(false),
    materials: text("materials"),
    materialsUnknown: boolean("materials_unknown").notNull().default(false),
    condition: text("condition"),
    flaws: text("flaws"),
    noFlaws: boolean("no_flaws").notNull().default(false),
    priceCents: integer("price_cents"),
    packageWeightOz: integer("package_weight_oz"),
    publishedAt: moment("published_at"),
    /** The item's place among the store's featured items, from 1. Empty if not featured. */
    featuredPosition: integer("featured_position"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    /**
     * Postgres fills this in on every save. Descriptive words also match their other
     * forms ("jackets" finds "jacket"). Size does not, because "S" would be ignored as
     * a leftover of "it's". "1970s" is also saved as "70s".
     */
    search: searchText("search").generatedAlwaysAs(
      sql`to_tsvector('english', name || ' ' || description || ' ' || coalesce(category, '') || ' ' || coalesce(brand, '') || ' ' || coalesce(materials, '')) || to_tsvector('simple', coalesce(size, '') || ' ' || coalesce(era, '') || ' ' || coalesce(right(era, 3), ''))`,
    ),
  },
  (table) => [
    index("listings_store_id_idx").on(table.storeId),
    index("listings_status_published_at_idx").on(table.status, table.publishedAt),
    uniqueIndex("listings_store_id_featured_position_unique").on(
      table.storeId,
      table.featuredPosition,
    ),
    index("listings_search_idx").using("gin", table.search),
    check("listings_price_check", sql`${table.priceCents} >= 100`),
    check("listings_weight_check", sql`${table.packageWeightOz} > 0`),
    // With the unique index above, this allows at most three featured items for each store.
    check("listings_featured_position_check", sql`${table.featuredPosition} between 1 and 3`),
    // An item on hold keeps its place, in case the buyer does not finish.
    check(
      "listings_featured_status_check",
      sql`${table.featuredPosition} is null or ${table.status} in ('published', 'reserved')`,
    ),
    // A last line of defense: buyers never see an item without these, whatever the code does.
    check(
      "listings_complete_check",
      sql`${table.status} in ('draft', 'removed') or (${table.name} <> '' and ${table.category} is not null and ${table.era} is not null and ${table.condition} is not null and ${table.priceCents} is not null and ${table.packageWeightOz} is not null and ${table.publishedAt} is not null)`,
    ),
  ],
);

const listingId = () =>
  uuid("listing_id")
    .notNull()
    .references(() => listings.id, { onDelete: "cascade" });

/** A listing's photos. The files are in photo storage. */
export const photos = pgTable(
  "photos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    listingId: listingId(),
    imageUrl: text("image_url").notNull(),
    type: photoType("type").notNull(),
    /** The place on the form, from 1 to 8. One photo per place also limits the total. */
    position: integer("position").notNull(),
    /** Read aloud by screen readers. Empty only until the seller writes it. */
    description: text("description").notNull().default(""),
  },
  (table) => [
    uniqueIndex("photos_listing_id_position_unique").on(table.listingId, table.position),
    check("photos_position_check", sql`${table.position} between 1 and 8`),
  ],
);

/** A listing's measurements, one row each because categories need different ones. */
export const measurements = pgTable(
  "measurements",
  {
    listingId: listingId(),
    name: text("name").notNull(),
    inches: numeric("inches", { precision: 5, scale: 2, mode: "number" }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.listingId, table.name] })],
);

// Relations change nothing in the database. They let one query load a listing with its parts.
export const listingRelations = relations(listings, ({ one, many }) => ({
  store: one(stores, { fields: [listings.storeId], references: [stores.id] }),
  photos: many(photos),
  measurements: many(measurements),
}));
export const photoRelations = relations(photos, ({ one }) => ({
  listing: one(listings, { fields: [photos.listingId], references: [listings.id] }),
}));
export const measurementRelations = relations(measurements, ({ one }) => ({
  listing: one(listings, { fields: [measurements.listingId], references: [listings.id] }),
}));
