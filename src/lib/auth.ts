import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";

import { getDb, schema, type DB } from "@/db";

export function createAuth(db: DB, opts: { secret?: string; baseURL?: string } = {}) {
  return betterAuth({
    database: drizzleAdapter(db, { provider: "pg", schema }),
    secret: opts.secret ?? process.env.BETTER_AUTH_SECRET,
    baseURL: opts.baseURL ?? process.env.BETTER_AUTH_URL,
    emailAndPassword: { enabled: true, minPasswordLength: 8, autoSignIn: true },
    plugins: [nextCookies()], // lets server actions set the login cookie
  });
}

let _auth: ReturnType<typeof createAuth> | undefined;

/** Created on first use so `next build` works without secrets. */
export function getAuth() {
  _auth ??= createAuth(getDb());
  return _auth;
}
