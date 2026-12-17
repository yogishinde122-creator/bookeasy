import { asc, eq } from "drizzle-orm";
import { redirect } from "next/navigation";

import { ServiceForm } from "@/components/forms";
import { Card, formatPrice } from "@/components/ui";
import { getDb } from "@/db";
import { service } from "@/db/schema";
import { requireOwner } from "@/lib/session";
import { toggleServiceAction } from "../actions";

export default async function ServicesPage() {
  const { biz } = await requireOwner();
  if (!biz) redirect("/dashboard");
  const rows = await getDb().select().from(service).where(eq(service.businessId, biz.id)).orderBy(asc(service.name));

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold">Services</h1>
      <Card><ServiceForm /></Card>
      {rows.length === 0 ? <p className="text-sm text-slate-500">Add your first service so customers can book it.</p> : null}
      {rows.map((s) => (
        <Card key={s.id} className="flex items-center justify-between gap-3">
          <div className={s.active ? "" : "opacity-50"}>
            <p className="font-semibold">{s.name}</p>
            <p className="text-sm text-slate-500">{s.durationMin} min · {formatPrice(s.priceInr)}</p>
          </div>
          <form action={toggleServiceAction}>
            <input type="hidden" name="id" value={s.id} />
            <input type="hidden" name="active" value={String(s.active)} />
            <button className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">{s.active ? "Hide" : "Show"}</button>
          </form>
        </Card>
      ))}
    </div>
  );
}
