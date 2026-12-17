import { drizzle } from "drizzle-orm/node-postgres";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { Pool } from "pg";

import * as schema from "./schema";

/** Works with the real database and with the in-memory one used in tests. */
export type DB = PgDatabase<PgQueryResultHKT, typeof schema>;

// Next.js can load this file in several bundles (pages, route handlers, server actions).
// Keeping the pool on globalThis guarantees one pool per server process.
const globalForDb = globalThis as unknown as { __bookeasyDb?: ReturnType<typeof create> };

function create() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local and fill it in.");
  const pool = new Pool({ connectionString: url, max: Number(process.env.DATABASE_POOL_MAX ?? 5) });
  return drizzle(pool, { schema });
}

/** Created on first use so `next build` works without a database. */
export function getDb(): DB {
  globalForDb.__bookeasyDb ??= create();
  return globalForDb.__bookeasyDb;
}

export { schema };
