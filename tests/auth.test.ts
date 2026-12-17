import { beforeAll, describe, expect, it } from "vitest";

import { schema, type DB } from "@/db";
import { createAuth } from "@/lib/auth";
import { testDb } from "./helpers";

let db: DB;
let auth: ReturnType<typeof createAuth>;

beforeAll(async () => {
  ({ db } = await testDb());
  auth = createAuth(db, { secret: "test-secret-test-secret-test-secret-1234", baseURL: "http://localhost:3000" });
});

describe("owner login (Better Auth on Postgres)", () => {
  it("signs up, then signs in with the same password", async () => {
    const up = await auth.api.signUpEmail({ body: { name: "Owner", email: "owner@example.com", password: "correct-horse-1" } });
    expect(up.user.email).toBe("owner@example.com");

    const inn = await auth.api.signInEmail({ body: { email: "owner@example.com", password: "correct-horse-1" } });
    expect(inn.user.id).toBe(up.user.id);
  });

  it("rejects a wrong password and a too-short password", async () => {
    await expect(auth.api.signInEmail({ body: { email: "owner@example.com", password: "wrong-password" } })).rejects.toBeTruthy();
    await expect(auth.api.signUpEmail({ body: { name: "X", email: "x@example.com", password: "short" } })).rejects.toBeTruthy();
  });

  it("stores only a hash, never the plain password", async () => {
    const rows = await db.select({ password: schema.account.password }).from(schema.account);
    expect(rows.length).toBeGreaterThan(0);
    for (const r of rows) {
      expect(r.password).toBeTruthy();
      expect(r.password).not.toContain("correct-horse-1");
    }
  });
});
