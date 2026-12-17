/** Creates the public demo shop at /b/glow-salon. Safe to run more than once. */
import { getDb, schema } from "../src/db";

async function main() {
  const db = getDb();
  const [biz] = await db
    .insert(schema.business)
    .values({ name: "Glow Salon (demo)", slug: "glow-salon", phone: "98765 43210", openTime: "10:00", closeTime: "19:00", slotMinutes: 30, workingDays: [1, 2, 3, 4, 5, 6] })
    .onConflictDoNothing({ target: schema.business.slug })
    .returning();
  if (!biz) {
    console.log("Demo shop already exists.");
    process.exit(0);
  }
  await db.insert(schema.service).values([
    { businessId: biz.id, name: "Haircut", durationMin: 30, priceInr: 300 },
    { businessId: biz.id, name: "Hair spa", durationMin: 60, priceInr: 900 },
    { businessId: biz.id, name: "Facial", durationMin: 60, priceInr: 1200 },
    { businessId: biz.id, name: "Beard trim", durationMin: 30, priceInr: 150 },
  ]);
  console.log("Demo shop created: /b/glow-salon");
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
