import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  index,
  integer,
  pgTable,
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
