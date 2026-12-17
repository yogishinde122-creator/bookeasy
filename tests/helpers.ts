import path from "node:path";

import { PGlite } from "@electric-sql/pglite";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";

import type { DB } from "@/db";
import * as schema from "@/db/schema";

/** A fresh in-memory Postgres with the real migrations applied. */
export async function testDb() {
  const client = new PGlite({ extensions: { btree_gist } });
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
  return { db: db as unknown as DB, client };
}

export async function seedShop(db: DB) {
  const [biz] = await db
    .insert(schema.business)
    .values({ name: "Test Salon", slug: "test-salon", openTime: "10:00", closeTime: "13:00", slotMinutes: 30, workingDays: [0, 1, 2, 3, 4, 5, 6] })
    .returning();
  const [svc] = await db
    .insert(schema.service)
    .values({ businessId: biz.id, name: "Haircut", durationMin: 30, priceInr: 300 })
    .returning();
  return { biz, svc };
}
