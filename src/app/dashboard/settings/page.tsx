import { redirect } from "next/navigation";

import { BusinessForm } from "@/components/forms";
import { Card } from "@/components/ui";
import { requireOwner } from "@/lib/session";

export default async function SettingsPage() {
  const { biz } = await requireOwner();
  if (!biz) redirect("/dashboard");
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold">Settings</h1>
      <Card><BusinessForm mode="update" biz={biz} /></Card>
      <p className="text-xs text-slate-400">Times are in India time (IST).</p>
    </div>
  );
}
