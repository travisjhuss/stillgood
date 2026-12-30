import { sql } from "drizzle-orm";
import { afterAll, expect, it } from "vitest";
import { db, pool } from "./client";

afterAll(() => pool.end());

it("runs a query against a real Postgres database", async () => {
  const result = await db.execute<{ answer: number }>(sql`select 1 as answer`);
  expect(result.rows).toEqual([{ answer: 1 }]);
});
